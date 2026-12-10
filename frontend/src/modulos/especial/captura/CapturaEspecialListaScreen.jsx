import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import { ESTATUS } from '../../../comun/estatus';
import { formatearFecha, nombreMes } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import Dialogo from '../../../comun/componentes/Dialogo';
import Encabezado from '../../../comun/componentes/Encabezado';
import EstadoVacio from '../../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import Opciones from '../../../comun/componentes/Opciones';
import Paginador from '../../../comun/componentes/Paginador';
import PestanasPrograma from '../../../comun/componentes/PestanasPrograma';
import Selector from '../../../comun/componentes/Selector';
import Tabla, { DosLineas } from '../../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../../comun/hooks/usePaginado';
import { useSesion } from '../../auth/AuthContext';
import { catalogoApi } from '../../catalogo/api';
import { especialApi } from '../api';

const TEXTO_ABRIR = { OBSERVADO: 'Corregir', BORRADOR: 'Continuar' };

export default function CapturaEspecialListaScreen() {
  const { token, usuario } = useSesion();
  const ubicacion = useLocation();
  const sinSecretaria = !usuario.secretaria;
  const [periodos, setPeriodos] = useState(null);
  const [estrategias, setEstrategias] = useState([]);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(ubicacion.state?.mensaje ?? null);
  const [filtro, setFiltro] = useState('TODOS');
  const [estrategiaId, setEstrategiaId] = useState('');
  const [buscar, setBuscar] = useState('');
  const [eliminar, setEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    if (sinSecretaria) return;
    let cancelado = false;
    Promise.all([catalogoApi.periodosAbiertos(token), especialApi.estrategias(token)])
      .then(([p, e]) => {
        if (cancelado) return;
        setPeriodos(p);
        setEstrategias(e.map((x) => ({ valor: String(x.id), texto: `${x.clave}. ${x.nombre}` })));
      })
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [sinSecretaria, token]);

  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page) =>
      especialApi.misRegistros(token, {
        page,
        size: 10,
        q,
        estatus: filtro === 'TODOS' ? undefined : filtro,
        estrategiaId: estrategiaId ? Number(estrategiaId) : undefined,
      }),
    [token, q, filtro, estrategiaId],
  );
  const lista = usePaginado(sinSecretaria ? null : pedir);
  const hayFiltros = filtro !== 'TODOS' || !!estrategiaId || !!q;

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      await especialApi.eliminar(token, eliminar.id);
      setExito('Se eliminó el borrador.');
      lista.recargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setEliminar(null);
      setEliminando(false);
    }
  };

  const columnas = [
    {
      titulo: 'Programa o actividad',
      render: (r) => (
        <DosLineas
          principal={r.nombreActividad}
          secundario={
            r.fechaEnvio
              ? `Enviado ${formatearFecha(r.fechaEnvio)}`
              : `Actualizado ${formatearFecha(r.fechaActualizacion ?? r.fechaCreacion)}`
          }
        />
      ),
    },
    { titulo: 'Línea de acción', render: (r) => r.lineaAccion.split(' ')[0] },
    {
      titulo: 'Periodo',
      render: (r) => <DosLineas principal={r.periodo.etiqueta} secundario={nombreMes(r.mesReportado)} />,
    },
    { titulo: 'NNA', alinear: 'right', render: (r) => r.totalNna.toLocaleString('es-MX') },
    { titulo: 'Estatus', render: (r) => <ChipEstatus estatus={r.estatus} /> },
    {
      titulo: 'Acciones',
      alinear: 'right',
      render: (r) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" variant="outlined" component={RouterLink} to={`/captura/especial/${r.id}`}>
            {TEXTO_ABRIR[r.estatus] ?? 'Ver'}
          </Button>
          {r.estatus === 'BORRADOR' ? (
            <Button size="small" variant="outlined" color="error" onClick={() => setEliminar(r)}>
              Eliminar
            </Button>
          ) : null}
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Captura · Programa Especial NNA"
        subtitulo="Acciones de tu secretaría en las líneas de acción del Programa Especial."
        accion={
          periodos?.length ? (
            <Button variant="contained" startIcon={<AddRounded />} component={RouterLink} to="/captura/especial/nuevo">
              Nuevo registro
            </Button>
          ) : null
        }
      />
      <PestanasPrograma base="/captura" actual="especial" />

      {sinSecretaria ? (
        <Alert severity="info">
          Tu cuenta no tiene una secretaría asignada, por eso aquí no puedes registrar acciones.
        </Alert>
      ) : (
        <>
          {periodos && !periodos.length ? (
            <Alert severity="info">
              No hay ningún periodo de captura abierto. Cuando la Secretaría Ejecutiva abra un trimestre podrás
              registrar acciones.
            </Alert>
          ) : null}
          {exito ? (
            <Alert severity="success" onClose={() => setExito(null)}>
              {exito}
            </Alert>
          ) : null}
          {error || lista.error ? <Alert severity="error">{error ?? lista.error}</Alert> : null}

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              size="small"
              label="Buscar"
              placeholder="Nombre, descripción o línea de acción"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              sx={{ flex: '2 1 280px' }}
            />
            <Selector
              etiqueta="Estrategia"
              todos="Todas"
              opciones={estrategias}
              valor={estrategiaId}
              onCambiar={setEstrategiaId}
            />
          </Stack>
          <Opciones
            etiqueta="Estatus"
            valor={filtro}
            onCambiar={setFiltro}
            opciones={[
              { valor: 'TODOS', texto: 'Todos' },
              ...Object.keys(ESTATUS).map((e) => ({ valor: e, texto: ESTATUS[e].texto })),
            ]}
          />

          {lista.primeraCarga ? (
            <Cargando />
          ) : (
            <Tabla
              columnas={columnas}
              filas={lista.filas}
              clave={(r) => r.id}
              anchoMinimo={880}
              vacio={
                <EstadoVacio
                  icono={<EditNoteOutlined fontSize="large" />}
                  titulo={hayFiltros ? 'Sin resultados' : 'Aún no tienes registros'}
                  texto={
                    hayFiltros
                      ? 'Ningún registro coincide con la búsqueda o los filtros.'
                      : 'Usa «Nuevo registro» para capturar la primera acción del Programa Especial.'
                  }
                />
              }
            />
          )}
          <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} />
          <Typography variant="body2" color="text.secondary">
            Solo puedes editar los registros en Borrador u Observado, y eliminar los que están en Borrador.
          </Typography>
        </>
      )}

      <Dialogo
        abierto={!!eliminar}
        titulo="¿Eliminar este borrador?"
        ancho="xs"
        onCerrar={() => setEliminar(null)}
        acciones={
          <>
            <Button onClick={() => setEliminar(null)}>Cancelar</Button>
            <Button variant="contained" color="error" loading={eliminando} onClick={confirmarEliminar}>
              Eliminar
            </Button>
          </>
        }
      >
        <Typography>Se borrará «{eliminar?.nombreActividad}». Esta acción no se puede deshacer.</Typography>
      </Dialogo>
    </>
  );
}
