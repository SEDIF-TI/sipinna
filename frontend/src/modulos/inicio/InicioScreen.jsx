import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import ReplyRounded from '@mui/icons-material/ReplyRounded';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import DoneAllRounded from '@mui/icons-material/DoneAllRounded';
import { todasLasPaginas } from '../../comun/api/pagina';
import { useAvisar } from '../../comun/avisos/Avisos';
import Cargando from '../../comun/componentes/Cargando';
import DialogoDecision from '../../comun/componentes/DialogoDecision';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../comun/componentes/Estatus';
import { Indicador, Indicadores } from '../../comun/componentes/Indicador';
import Tabla, { DosLineas } from '../../comun/componentes/Tabla';
import { esEditable, sePuedeRevisar } from '../../comun/estatus';
import { formatearFecha, nombreMes } from '../../comun/fechas';
import { useSesion } from '../auth/AuthContext';
import { esCapturista } from '../auth/roles';
import { EVENTO_PERIODOS, claveSinPeriodo } from '../../app/useVigilarPeriodos';
import { catalogoApi } from '../catalogo/api';
import { especialApi, seguimientoEspecialApi } from '../especial/api';
import { proespinnaApi, seguimientoApi } from '../proespinna/api';

/**
 * Los dos programas se piden y se muestran igual; solo cambian la API, las rutas y la clave de la estrategia.
 * El capturista ve los de su secretaría (con borradores); quien revisa, lo que enviaron todas (sin borradores).
 */
const PROGRAMAS = [
  {
    clave: 'proespinna',
    nombre: 'PROESPINNA',
    captura: proespinnaApi,
    revision: seguimientoApi,
    formulario: (id) => `/captura/${id}`,
    nuevo: '/captura/nuevo',
    detalle: (id) => `/seguimiento/${id}`,
    claveEstrategia: (r) => r.estrategia.clave,
  },
  {
    clave: 'especial',
    nombre: 'Programa Especial',
    captura: especialApi,
    revision: seguimientoEspecialApi,
    formulario: (id) => `/captura/especial/${id}`,
    nuevo: '/captura/especial/nuevo',
    detalle: (id) => `/seguimiento/especial/${id}`,
    claveEstrategia: (r) => r.lineaAccion.split(' ')[0],
  },
];

/** Tarjetas que filtran la tabla. "Por revisar" junta ENVIADO y EN_REVISION. */
const FILTROS = {
  borradores: { titulo: 'Borradores', estatus: ['BORRADOR'] },
  porRevisar: { titulo: 'Por revisar', estatus: ['ENVIADO', 'EN_REVISION'], color: '#C48C00' },
  observados: { titulo: 'Con observaciones', estatus: ['OBSERVADO'], color: 'error.main' },
  aprobados: { titulo: 'Aprobados', estatus: ['APROBADO'], color: 'success.main' },
};

const fechaDe = (r) => r.fechaEnvio ?? r.fechaActualizacion ?? r.fechaCreacion ?? '';
const yaAvisado = 'sipinna.avisoObservados';

export default function InicioScreen() {
  const { usuario, modulos, token } = useSesion();
  const avisar = useAvisar();
  const capturista = esCapturista(usuario.rol);
  const puedeCapturar = capturista && modulos.includes('captura') && !!usuario.secretaria;
  const puedeRevisar = !capturista && modulos.includes('seguimiento');
  const [registros, setRegistros] = useState(null);
  const [borradoresOtros, setBorradoresOtros] = useState(null); // para quien revisa: borradores que aún no llegan
  const [hayPeriodo, setHayPeriodo] = useState(false);
  const [error, setError] = useState(null);
  const [decision, setDecision] = useState(null); // { tipo: 'aprobar' | 'observar', registro }

  // El filtro vive en la URL (?programa=especial&estatus=observados): al regresar de un registro sigue igual.
  const [params, setParams] = useSearchParams();
  const programa = params.get('programa') ?? 'todos';
  const filtro = FILTROS[params.get('estatus')] ? params.get('estatus') : null;
  const cambiarParam = (clave, valor) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (valor) n.set(clave, valor);
        else n.delete(clave);
        return n;
      },
      { replace: true },
    );

  useEffect(() => {
    if (!puedeCapturar && !puedeRevisar) return;
    let cancelado = false;
    const pedirPrograma = (p) =>
      todasLasPaginas((page, size) =>
        puedeCapturar ? p.captura.misRegistros(token, { page, size }) : p.revision.bandeja(token, { page, size }),
      ).then((lista) => lista.map((r) => ({ ...r, programa: p, fila: `${p.clave}-${r.id}` })));

    Promise.all([
      ...PROGRAMAS.map(pedirPrograma),
      puedeCapturar ? catalogoApi.periodosAbiertos(token) : Promise.resolve([]),
      puedeRevisar ? Promise.all(PROGRAMAS.map((p) => p.revision.resumen(token))) : Promise.resolve(null),
    ])
      .then(([pro, esp, periodos, resumenes]) => {
        if (cancelado) return;
        setRegistros([...pro, ...esp].sort((a, b) => fechaDe(b).localeCompare(fechaDe(a))));
        setHayPeriodo(periodos.length > 0);
        setBorradoresOtros(resumenes ? resumenes[0].borradores + resumenes[1].borradores : null);
      })
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [puedeCapturar, puedeRevisar, token]);

  // Si el vigilante de periodos (AppLayout) detecta que se abrió o se cerró uno, se actualizan los botones.
  useEffect(() => {
    const alCambiar = (e) => setHayPeriodo(e.detail.length > 0);
    window.addEventListener(EVENTO_PERIODOS, alCambiar);
    return () => window.removeEventListener(EVENTO_PERIODOS, alCambiar);
  }, []);

  // Sin periodo abierto: se avisa con una gota (una vez por sesión y por cuenta); queda en la campana.
  useEffect(() => {
    if (!puedeCapturar || !registros || hayPeriodo) return;
    try {
      const clave = claveSinPeriodo(usuario.id ?? usuario.username);
      if (sessionStorage.getItem(clave)) return;
      sessionStorage.setItem(clave, '1');
    } catch {
      // sin sessionStorage se avisa cada vez que se entra al Inicio
    }
    avisar('No hay un periodo abierto. Podrás capturar cuando la Secretaría Ejecutiva abra uno.', {
      tipo: 'info',
      grupo: 'periodo',
    });
  }, [puedeCapturar, registros, hayPeriodo, avisar, usuario.id, usuario.username]);

  const observados = useMemo(() => (registros ?? []).filter((r) => r.estatus === 'OBSERVADO'), [registros]);

  // Al entrar, una gota avisa de lo que el administrador regresó (una vez por sesión), con atajo a corregir.
  useEffect(() => {
    if (!capturista || !observados.length) return;
    try {
      const clave = `${yaAvisado}.${usuario.id ?? usuario.username}`; // una vez por sesión y por cuenta
      if (sessionStorage.getItem(clave)) return;
      sessionStorage.setItem(clave, '1');
    } catch {
      // sin sessionStorage se avisa cada vez que se entra al Inicio
    }
    const primero = observados[0];
    avisar(
      observados.length === 1
        ? `El administrador regresó «${primero.nombreActividad}» con observaciones.`
        : `Tienes ${observados.length} registros regresados con observaciones.`,
      { tipo: 'info', accion: { texto: 'Corregir', ruta: primero.programa.formulario(primero.id) } },
    );
  }, [capturista, observados, avisar, usuario.id, usuario.username]);

  const delPrograma = (registros ?? []).filter((r) => programa === 'todos' || r.programa.clave === programa);
  const cuantos = (clave) => delPrograma.filter((r) => FILTROS[clave].estatus.includes(r.estatus)).length;
  const visibles = filtro ? delPrograma.filter((r) => FILTROS[filtro].estatus.includes(r.estatus)) : delPrograma;
  const tarjetas = capturista
    ? ['borradores', 'porRevisar', 'observados', 'aprobados']
    : ['porRevisar', 'observados', 'aprobados'];

  const decidir = async (comentario) => {
    const { tipo, registro: r } = decision;
    if (tipo === 'aprobar') await r.programa.revision.aprobar(token, r.id, comentario || null);
    else await r.programa.revision.observar(token, r.id, comentario);
    // Se cambia el estatus en la tabla sin volver a pedir todo.
    const nuevo = tipo === 'aprobar' ? 'APROBADO' : 'OBSERVADO';
    setRegistros((lista) => lista.map((x) => (x.fila === r.fila ? { ...x, estatus: nuevo } : x)));
    setDecision(null);
    avisar(
      tipo === 'aprobar'
        ? `Se aprobó «${r.nombreActividad}».`
        : `Se regresó «${r.nombreActividad}» a ${r.secretaria.nombre} con observaciones.`,
    );
  };

  const columnas = [
    {
      titulo: 'Programa o actividad',
      flex: 2,
      valor: (r) => r.nombreActividad,
      render: (r) => (
        <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
          <Chip size="small" variant="outlined" label={r.programa.nombre} sx={{ height: 22, fontSize: 11 }} />
          <DosLineas principal={r.nombreActividad} secundario={r.secretaria.nombre} />
        </Stack>
      ),
    },
    { titulo: 'Capturó', valor: (r) => r.creadoPor, render: (r) => r.creadoPor, ancho: 140 },
    {
      titulo: 'Estrategia',
      valor: (r) => r.programa.claveEstrategia(r),
      render: (r) => r.programa.claveEstrategia(r),
      ancho: 110,
    },
    {
      titulo: 'Periodo',
      valor: (r) => `${r.periodo.etiqueta} ${String(r.mesReportado ?? 0).padStart(2, '0')}`,
      render: (r) => <DosLineas principal={r.periodo.etiqueta} secundario={nombreMes(r.mesReportado)} />,
    },
    {
      titulo: 'NNA',
      alinear: 'right',
      ancho: 90,
      valor: (r) => r.totalNna,
      render: (r) => r.totalNna.toLocaleString('es-MX'),
    },
    {
      titulo: 'Estatus',
      ancho: 150,
      valor: (r) => r.estatus,
      render: (r) => (
        <Stack spacing={0.25}>
          <ChipEstatus estatus={r.estatus} revisor={!capturista} />
          <Typography variant="caption" color="text.secondary">
            {formatearFecha(fechaDe(r))}
          </Typography>
        </Stack>
      ),
    },
    {
      titulo: 'Acciones',
      alinear: 'right',
      ancho: capturista ? 130 : 190,
      render: (r) =>
        capturista ? (
          <Button
            size="small"
            variant={r.estatus === 'OBSERVADO' ? 'contained' : 'outlined'}
            color={r.estatus === 'OBSERVADO' ? 'error' : 'primary'}
            component={RouterLink}
            to={r.programa.formulario(r.id)}
          >
            {r.estatus === 'OBSERVADO' ? 'Corregir' : esEditable(r.estatus) ? 'Editar' : 'Ver'}
          </Button>
        ) : (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            {sePuedeRevisar(r.estatus) ? (
              <>
                <Tooltip title="Aprobar">
                  <IconButton
                    size="small"
                    aria-label={`Aprobar ${r.nombreActividad}`}
                    onClick={() => setDecision({ tipo: 'aprobar', registro: r })}
                    sx={{ color: 'success.main', border: '1px solid', borderColor: 'divider' }}
                  >
                    <CheckRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Regresar con observaciones">
                  <IconButton
                    size="small"
                    aria-label={`Regresar ${r.nombreActividad} con observaciones`}
                    onClick={() => setDecision({ tipo: 'observar', registro: r })}
                    sx={{ color: 'error.main', border: '1px solid', borderColor: 'divider' }}
                  >
                    <ReplyRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            ) : null}
            <Button size="small" variant="outlined" component={RouterLink} to={r.programa.detalle(r.id)}>
              {sePuedeRevisar(r.estatus) ? 'Revisar' : 'Ver'}
            </Button>
          </Stack>
        ),
    },
  ];

  return (
    <>
      <Encabezado
        // El capturista ve solo el nombre de su dependencia; quien revisa, el saludo con su usuario.
        titulo={capturista ? (usuario.secretaria ?? 'Sin secretaría asignada') : `Hola, ${usuario.username}`}
        subtitulo={capturista ? undefined : 'Esto es lo que enviaron las secretarías en los dos programas.'}
        accion={
          puedeCapturar && hayPeriodo ? (
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              <Button variant="contained" startIcon={<AddRounded />} component={RouterLink} to={PROGRAMAS[0].nuevo}>
                Nuevo PROESPINNA
              </Button>
              <Button variant="outlined" startIcon={<AddRounded />} component={RouterLink} to={PROGRAMAS[1].nuevo}>
                Nuevo Programa Especial
              </Button>
            </Stack>
          ) : null
        }
      />

      {capturista && !usuario.secretaria ? (
        <Alert severity="warning">
          Tu cuenta no tiene una secretaría asignada. Pide al administrador que te asigne una para poder capturar.
        </Alert>
      ) : null}
      {!capturista && !puedeRevisar ? (
        <Alert severity="info">
          Tu cuenta no revisa registros. Puedes ver la información en{' '}
          <Button size="small" component={RouterLink} to="/consulta">
            Consulta
          </Button>
        </Alert>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      {/* Cuadro de revisión: lo que el administrador regresó, con su comentario y el atajo para corregir. */}
      {capturista && observados.length ? (
        <Card sx={{ borderColor: 'error.light', bgcolor: 'rgba(179,38,30,.03)' }}>
          <CardContent>
            <Typography variant="h3" sx={{ mb: 0.5 }}>
              {observados.length === 1
                ? 'Un registro necesita correcciones'
                : `${observados.length} registros necesitan correcciones`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              El administrador los regresó con estos comentarios. Corrígelos y vuelve a enviarlos.
            </Typography>
            <Stack spacing={1.5}>
              {observados.map((r) => (
                <Stack
                  key={r.fila}
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    alignItems: { sm: 'center' },
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }}>
                      {r.nombreActividad}{' '}
                      <Typography component="span" variant="caption" color="text.secondary">
                        · {r.programa.nombre}
                      </Typography>
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'error.dark', mt: 0.25 }}>
                      «{r.observacion ?? 'Sin comentario'}»
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<EditNoteOutlined />}
                    component={RouterLink}
                    to={r.programa.formulario(r.id)}
                    sx={{ flexShrink: 0 }}
                  >
                    Corregir
                  </Button>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      {/* Tarjetas que filtran: un clic filtra la tabla, otro clic quita el filtro. */}
      <Indicadores>
        {tarjetas.map((clave) => (
          <Indicador
            key={clave}
            titulo={FILTROS[clave].titulo}
            valor={registros ? cuantos(clave) : undefined}
            color={FILTROS[clave].color}
            activo={filtro === clave}
            onClick={() => cambiarParam('estatus', filtro === clave ? null : clave)}
            nota={filtro === clave ? 'Filtrando · clic para quitar' : 'Clic para filtrar'}
          />
        ))}
        {!capturista && borradoresOtros != null ? (
          <Indicador titulo="Borradores en captura" valor={borradoresOtros} nota="Aún no los envían" />
        ) : null}
      </Indicadores>

      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={programa}
          onChange={(_, v) => v && cambiarParam('programa', v === 'todos' ? null : v)}
          aria-label="Programa"
          sx={{
            gap: 1,
            '& .MuiToggleButton-root': {
              borderRadius: '999px !important',
              border: '1px solid',
              borderColor: 'divider',
              px: 2,
            },
          }}
        >
          <ToggleButton value="todos">Todos los programas</ToggleButton>
          {PROGRAMAS.map((p) => (
            <ToggleButton key={p.clave} value={p.clave}>
              {p.nombre}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {filtro ? (
          <Button size="small" onClick={() => cambiarParam('estatus', null)}>
            Quitar filtro «{FILTROS[filtro].titulo}»
          </Button>
        ) : null}
      </Stack>

      {(puedeCapturar || puedeRevisar) && !registros && !error ? (
        <Cargando />
      ) : registros ? (
        <Tabla
          columnas={columnas}
          filas={visibles}
          clave={(r) => r.fila}
          estatus={(r) => r.estatus}
          buscador
          anchoMinimo={1080}
          vacio={
            registros.length ? (
              <EstadoVacio
                icono={<DoneAllRounded fontSize="large" />}
                titulo="Nada con este filtro"
                texto="Prueba con otra tarjeta u otro programa."
              />
            ) : (
              <EstadoVacio
                icono={<EditNoteOutlined fontSize="large" />}
                titulo={capturista ? 'Aún no tienes capturas' : 'Todavía no llega nada'}
                texto={
                  capturista
                    ? hayPeriodo
                      ? 'Usa los botones de arriba para registrar la información de tu secretaría.'
                      : 'Podrás capturar cuando la Secretaría Ejecutiva abra un periodo.'
                    : 'Cuando las secretarías envíen sus capturas, aparecerán aquí para que las revises.'
                }
              />
            )
          }
        />
      ) : null}

      {decision ? (
        <DialogoDecision
          tipo={decision.tipo}
          nombre={decision.registro.nombreActividad}
          onCerrar={() => setDecision(null)}
          onConfirmar={decidir}
        />
      ) : null}
    </>
  );
}
