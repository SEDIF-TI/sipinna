import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Box, Button, Card, CardContent, LinearProgress, Stack, Tab, Tabs } from '@mui/material';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import Cargando from '../../comun/componentes/Cargando';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import Opciones from '../../comun/componentes/Opciones';
import Selector from '../../comun/componentes/Selector';
import { useSesion } from '../auth/AuthContext';
import { ROLES } from '../auth/roles';
import { catalogoApi } from '../catalogo/api';
import { especialApi } from '../especial/api';
import { periodosApi } from '../periodo/api';
import { reporteApi } from './api';
import ReporteEspecial from './ReporteEspecial';
import ReporteProespinna from './ReporteProespinna';
import useAvisoDePantalla from '../../comun/avisos/useAvisoDePantalla';

// Lo que cambia entre programas: qué endpoint pedir, cuál Excel bajar, qué catálogo filtra
// y cómo saber si el reporte vino vacío.
const PROGRAMAS = {
  proespinna: {
    titulo: 'PROESPINNA',
    pedir: reporteApi.proespinna,
    excel: reporteApi.excelProespinna,
    filtro: { campo: 'objetivoId', etiqueta: 'Objetivo', catalogo: 'objetivos' },
    vacio: (r) => r.resumen.acciones === 0,
    Cuerpo: ReporteProespinna,
  },
  especial: {
    titulo: 'Programa Especial NNA',
    pedir: reporteApi.especial,
    excel: reporteApi.excelEspecial,
    filtro: { campo: 'estrategiaId', etiqueta: 'Estrategia', catalogo: 'estrategias' },
    vacio: (r) => r.resumen.registros === 0,
    Cuerpo: ReporteEspecial,
  },
};

const FILTROS_INICIALES = {
  alcance: 'aprobados',
  anio: '',
  trimestre: 0,
  secretariaId: '',
  objetivoId: '',
  estrategiaId: '',
};

// Módulo "reportes" (permiso VER_REPORTES). Todo viene ya sumado del backend: aquí solo se dibuja.
export default function ReportesScreen() {
  const { token, usuario } = useSesion();
  // El programa va en la URL (?programa=especial) para poder recargar sin perderlo.
  const [params, setParams] = useSearchParams();
  const programa = params.get('programa') === 'especial' ? 'especial' : 'proespinna';
  const config = PROGRAMAS[programa];

  const [catalogos, setCatalogos] = useState({ secretarias: [], objetivos: [], estrategias: [], anios: [] });
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [reporte, setReporte] = useState(null); // { programa, datos }
  const [error, setError] = useState(null);
  const [descargando, setDescargando] = useState(false);

  // Catálogos de los filtros (una sola vez).
  useEffect(() => {
    let cancelado = false;
    const periodos =
      usuario.rol === ROLES.SUPERADMINISTRADOR ? periodosApi.listar(token) : catalogoApi.periodosAbiertos(token);
    Promise.all([
      catalogoApi.secretarias(token),
      catalogoApi.objetivos(token),
      especialApi.estrategias(token).catch(() => []),
      periodos.catch(() => []),
    ])
      .then(([sec, obj, est, per]) => {
        if (cancelado) return;
        const anios = [...new Set([new Date().getFullYear(), ...per.map((p) => p.anio)])].sort((a, b) => b - a);
        setCatalogos({
          secretarias: sec.map((s) => ({ valor: String(s.id), texto: s.nombre })),
          objetivos: obj.map((o) => ({ valor: String(o.id), texto: `${o.clave}. ${o.nombre}` })),
          estrategias: est.map((e) => ({ valor: String(e.id), texto: `${e.clave}. ${e.nombre}` })),
          anios: anios.map((a) => ({ valor: String(a), texto: String(a) })),
        });
      })
      .catch(() => undefined); // sin catálogos los filtros quedan en "Todos"; el reporte sigue funcionando
    return () => {
      cancelado = true;
    };
  }, [token, usuario.rol]);

  // Lo que se manda al backend: sin filtros vacíos y solo el filtro propio de este programa.
  const consulta = useMemo(
    () => ({
      alcance: filtros.alcance,
      anio: filtros.anio ? Number(filtros.anio) : undefined,
      trimestre: filtros.trimestre || undefined,
      secretariaId: filtros.secretariaId ? Number(filtros.secretariaId) : undefined,
      [config.filtro.campo]: filtros[config.filtro.campo] ? Number(filtros[config.filtro.campo]) : undefined,
    }),
    [filtros, config],
  );

  // Cada cambio de programa o de filtro vuelve a pedir el reporte.
  useEffect(() => {
    let cancelado = false;
    config
      .pedir(token, consulta)
      .then((datos) => {
        if (cancelado) return;
        setReporte({ programa, datos, consulta });
        setError(null);
      })
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [token, consulta, config, programa]);

  // Mientras llega el reporte nuevo se deja ver el anterior con una barra de carga.
  const cargando = !reporte || reporte.consulta !== consulta;
  const actual = reporte?.programa === programa ? reporte.datos : null;
  const vacio = actual && config.vacio(actual);
  const cambiar = (campo) => (v) => setFiltros((f) => ({ ...f, [campo]: v }));

  const descargarExcel = async () => {
    setDescargando(true);
    try {
      await config.excel(token, consulta);
    } catch (e) {
      setError(e.message);
    } finally {
      setDescargando(false);
    }
  };

  const { Cuerpo } = config;

  useAvisoDePantalla(
    filtros.alcance === 'enviados' && 'Estos totales incluyen registros por revisar y observados: pueden cambiar.',
  );
  useAvisoDePantalla(error, { tipo: 'error', importante: true });

  return (
    <>
      <Encabezado
        titulo="Reportes y estadísticas"
        subtitulo="Totales y gráficas de lo que han reportado las secretarías."
        accion={
          <Button
            variant="contained"
            startIcon={<FileDownloadOutlined />}
            loading={descargando}
            disabled={!actual || vacio}
            onClick={descargarExcel}
          >
            Descargar Excel oficial
          </Button>
        }
      />
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={programa} onChange={(_, p) => setParams({ programa: p }, { replace: true })}>
          {Object.entries(PROGRAMAS).map(([clave, p]) => (
            <Tab key={clave} value={clave} label={p.titulo} />
          ))}
        </Tabs>
      </Box>

      <Card>
        <CardContent>
          <Stack spacing={2.5}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
              <Opciones
                etiqueta="Qué registros contar"
                valor={filtros.alcance}
                onCambiar={cambiar('alcance')}
                opciones={[
                  { valor: 'aprobados', texto: 'Solo aprobados' },
                  { valor: 'enviados', texto: 'Todos los enviados' },
                ]}
              />
              <Opciones
                etiqueta="Trimestre"
                valor={filtros.trimestre}
                onCambiar={cambiar('trimestre')}
                opciones={[{ valor: 0, texto: 'Todos' }, ...[1, 2, 3, 4].map((t) => ({ valor: t, texto: `T${t}` }))]}
              />
            </Stack>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
              <Selector
                etiqueta="Año"
                todos="Todos"
                opciones={catalogos.anios}
                valor={filtros.anio}
                onCambiar={cambiar('anio')}
              />
              <Selector
                etiqueta="Secretaría"
                todos="Todas"
                opciones={catalogos.secretarias}
                valor={filtros.secretariaId}
                onCambiar={cambiar('secretariaId')}
              />
              <Selector
                etiqueta={config.filtro.etiqueta}
                todos="Todos"
                opciones={catalogos[config.filtro.catalogo]}
                valor={filtros[config.filtro.campo]}
                onCambiar={cambiar(config.filtro.campo)}
              />
            </Stack>
          </Stack>
        </CardContent>
        {cargando && actual ? <LinearProgress /> : null}
      </Card>

      {!actual && !error ? <Cargando /> : null}

      {actual && vacio ? (
        <Card>
          <EstadoVacio
            icono={<BarChartOutlined fontSize="large" />}
            titulo="No hay registros que contar"
            texto="Ningún registro coincide con estos filtros."
          />
        </Card>
      ) : null}
      {actual && !vacio ? <Cuerpo r={actual} /> : null}
    </>
  );
}
