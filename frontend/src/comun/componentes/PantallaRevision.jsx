import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import UndoRounded from '@mui/icons-material/UndoRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import { sePuedeRevisar } from '../estatus';
import { formatearFecha } from '../fechas';
import { useAvisar } from '../avisos/Avisos';
import useAvisoDePantalla from '../avisos/useAvisoDePantalla';
import { useSesion } from '../../modulos/auth/AuthContext';
import Cargando from './Cargando';
import DialogoDecision from './DialogoDecision';
import Encabezado from './Encabezado';
import { ChipEstatus } from './Estatus';
import Historial from './Historial';
import Dialogo from './Dialogo';
import { componer, hilosDe, MAX_COMENTARIO, ObservacionesContext, separar } from '../observaciones';

/**
 * Pantalla de revisión de un registro (la usan los dos programas).
 * Si se llegó desde la bandeja, trae en location.state la COLA de pendientes y la URL de la bandeja:
 * así se muestra "3 de 12", hay Anterior / Siguiente y, al decidir, se abre el siguiente pendiente.
 *
 * @param {{ api: { detalle: Function, aprobar: Function, observar: Function }, Detalle: React.ComponentType<{registro: object}> }} props
 */
export default function PantallaRevision({ api, Detalle }) {
  const { id } = useParams();
  // key: al pasar al siguiente registro se empieza de cero (sin mostrar el anterior mientras carga).
  return <Revision key={id} id={Number(id)} api={api} Detalle={Detalle} />;
}

function Revision({ id, api, Detalle }) {
  const { token } = useSesion();
  const avisar = useAvisar();
  const navegar = useNavigate();
  const { pathname, state } = useLocation();
  const cola = Array.isArray(state?.cola) ? state.cola : [];
  const volverA = state?.volverA ?? '/';
  const posicion = cola.indexOf(pathname);
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState(null);
  const [decision, setDecision] = useState(null); // 'aprobar' | null
  // Observaciones por punto: { '2': 'texto', … } y el punto que se está escribiendo.
  const [obs, setObs] = useState({});
  const [editando, setEditando] = useState(null);
  const [confirmarRegreso, setConfirmarRegreso] = useState(false);
  const [regresando, setRegresando] = useState(false);
  // Nombre de cada punto ("Objetivo, estrategia…"): lo registran las secciones al dibujarse.
  const [titulos, setTitulos] = useState({});
  const registrarTitulo = useCallback(
    (n, nombre) => setTitulos((t) => (t[n] === nombre ? t : { ...t, [n]: nombre })),
    [],
  );

  useEffect(() => {
    let cancelado = false;
    api
      .detalle(token, id)
      .then((d) => !cancelado && setDetalle(d))
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [api, id, token]);

  // Si ya se había regresado antes, al entrar sale un aviso para que el revisor compruebe que lo corrigieron.
  useAvisoDePantalla(textoReenvio(detalle), { tipo: 'advertencia', importante: true });

  const ir = (ruta, nuevaCola = cola) => navegar(ruta, { state: { cola: nuevaCola, volverA } });
  const volver = { texto: cola.length ? 'Bandeja de revisión' : 'Inicio', a: volverA };

  if (error && !detalle) {
    return (
      <>
        <Encabezado volver={volver} titulo="Registro" />
        <Alert severity="error">{error}</Alert>
      </>
    );
  }
  if (!detalle) return <Cargando />;

  const r = detalle.registro;
  const revisable = sePuedeRevisar(r.estatus);
  // Si ya se había regresado antes, el revisor ve qué pidió para comprobar que lo corrigieron.
  const observacionAnterior = [...(detalle.historial ?? [])].reverse().find((h) => h.estatusNuevo === 'OBSERVADO');
  const anterior = separar(observacionAnterior?.comentario);
  // Lo que la capturista contestó al reenviar (el reenvío que siguió a esa observación).
  const respuestas = separar(reenvioDe(detalle.historial, observacionAnterior)?.comentario).porSeccion;

  const puntos = Object.keys(obs).sort((a, b) => Number(a) - Number(b));
  const texto = componer({ porSeccion: obs, titulos });
  const hayObservaciones = puntos.length > 0;
  const largoDeMas = texto.length > MAX_COMENTARIO;
  const irAlPunto = (n) =>
    document.getElementById(`seccion-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Lo que leen las secciones (Bloque): botón "Observar", cuadro para escribir y observación guardada.
  const contexto = {
    modo: 'revisar',
    obs,
    anteriores: anterior.porSeccion,
    respuestas,
    hilos: hilosDe(detalle.historial),
    editando,
    registrarTitulo,
    abrir: (n) => setEditando(n),
    cancelar: () => setEditando(null),
    guardar: (n, t) => {
      setObs((o) => ({ ...o, [n]: t }));
      setEditando(null);
    },
    quitar: (n) =>
      setObs((o) => {
        const { [n]: _, ...resto } = o;
        return resto;
      }),
  };

  const regresar = async () => {
    setRegresando(true);
    try {
      await decidir('observar', texto);
    } catch (e) {
      avisar(e.message, { tipo: 'error' });
      setRegresando(false);
    }
  };

  const decidir = async (tipo, comentario) => {
    if (tipo === 'aprobar') await api.aprobar(token, r.id, comentario || null);
    else await api.observar(token, r.id, comentario);
    const hecho =
      tipo === 'aprobar'
        ? `Se aprobó «${r.nombreActividad}».`
        : `Se regresó «${r.nombreActividad}» a ${r.secretaria.nombre} con ${
            puntos.length > 1 ? `${puntos.length} observaciones` : 'observaciones'
          }.`;
    // El registro ya no está pendiente: sale de la cola y se abre el que seguía.
    const restante = cola.filter((ruta) => ruta !== pathname);
    const siguiente = posicion >= 0 ? (restante[posicion] ?? restante[posicion - 1]) : undefined;
    if (siguiente) {
      avisar(`${hecho} ${restante.length === 1 ? 'Queda 1' : `Quedan ${restante.length}`} por revisar.`, {
        grupo: 'revision',
      });
      ir(siguiente, restante);
    } else {
      avisar(cola.length ? `${hecho} Terminaste los pendientes de la bandeja.` : hecho, { grupo: 'revision' });
      navegar(volverA);
    }
  };

  return (
    <>
      <Encabezado
        volver={volver}
        titulo={r.nombreActividad}
        subtitulo={`${r.secretaria.nombre} · capturó ${r.creadoPor} · enviado ${formatearFecha(r.fechaEnvio)}`}
        accion={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ChipEstatus estatus={r.estatus} revisor />
            {posicion >= 0 && cola.length > 1 ? (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ ml: 1, whiteSpace: 'nowrap' }}>
                  {posicion + 1} de {cola.length}
                </Typography>
                <Tooltip title="Anterior">
                  <span>
                    <IconButton
                      size="small"
                      aria-label="Registro anterior"
                      disabled={posicion === 0}
                      onClick={() => ir(cola[posicion - 1])}
                    >
                      <ChevronLeftRounded />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Siguiente">
                  <span>
                    <IconButton
                      size="small"
                      aria-label="Registro siguiente"
                      disabled={posicion === cola.length - 1}
                      onClick={() => ir(cola[posicion + 1])}
                    >
                      <ChevronRightRounded />
                    </IconButton>
                  </span>
                </Tooltip>
              </>
            ) : null}
          </Stack>
        }
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          {revisable ? (
            <ObservacionesContext.Provider value={contexto}>
              <Detalle registro={r} />
            </ObservacionesContext.Provider>
          ) : (
            <Detalle registro={r} />
          )}
        </Grid>
        {/* Columna de la derecha: se queda visible al bajar */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 96 } }}>
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h2" sx={{ fontSize: 18 }}>
                    Decisión
                  </Typography>
                  {revisable ? (
                    <>
                      <Typography variant="body2" color="text.secondary">
                        Usa «Observar» en cada punto que deba corregirse. Si todo está bien, apruébalo.
                        {cola.length > 1 ? ' Al decidir se abre el siguiente pendiente.' : ''}
                      </Typography>
                      {puntos.length ? (
                        <Box>
                          <Typography variant="overline" sx={{ fontWeight: 600, color: '#4A4A48' }}>
                            Observaciones ({puntos.length})
                          </Typography>
                          <Stack spacing={1} sx={{ mt: 0.5 }}>
                            {puntos.map((n) => (
                              <Button
                                key={n}
                                onClick={() => irAlPunto(n)}
                                sx={{
                                  display: 'block',
                                  textAlign: 'left',
                                  p: '8px 12px',
                                  border: '1px solid',
                                  borderColor: 'divider',
                                  borderRadius: '10px',
                                  color: 'text.primary',
                                  fontWeight: 400,
                                }}
                              >
                                <Typography component="span" variant="body2" sx={{ fontWeight: 700, color: '#6B4A00' }}>
                                  {titulos[n] ? `${n}. ${titulos[n]}` : `Punto ${n}`}
                                </Typography>
                                <Typography
                                  component="span"
                                  variant="body2"
                                  sx={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    overflowWrap: 'anywhere',
                                  }}
                                >
                                  {obs[n]}
                                </Typography>
                              </Button>
                            ))}
                          </Stack>
                        </Box>
                      ) : null}
                      {editando ? (
                        <Typography variant="caption" color="text.secondary">
                          Termina la observación del punto {editando} para decidir.
                        </Typography>
                      ) : null}
                      {largoDeMas ? (
                        <Alert severity="error" sx={{ py: 0 }}>
                          Las observaciones pasan de {MAX_COMENTARIO} caracteres ({texto.length}). Acórtalas.
                        </Alert>
                      ) : null}
                      <Button
                        variant="contained"
                        color="error"
                        startIcon={<UndoRounded />}
                        disabled={!hayObservaciones || !!editando || largoDeMas}
                        onClick={() => setConfirmarRegreso(true)}
                      >
                        {puntos.length > 1
                          ? `Regresar con ${puntos.length} observaciones`
                          : puntos.length === 1
                            ? 'Regresar con 1 observación'
                            : 'Regresar con observaciones'}
                      </Button>
                      <Button
                        variant={hayObservaciones ? 'outlined' : 'contained'}
                        color="success"
                        startIcon={<CheckCircleOutlineRounded />}
                        disabled={hayObservaciones || !!editando}
                        onClick={() => setDecision('aprobar')}
                      >
                        Aprobar
                      </Button>
                      {hayObservaciones ? (
                        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mt: -1 }}>
                          Para aprobar, quita las observaciones.
                        </Typography>
                      ) : null}
                    </>
                  ) : r.estatus === 'OBSERVADO' ? (
                    <Alert severity="warning">
                      Se regresó a la secretaría. Volverá a la bandeja cuando lo corrijan y lo reenvíen.
                    </Alert>
                  ) : r.estatus === 'APROBADO' ? (
                    <Alert severity="success">Este registro ya está aprobado.</Alert>
                  ) : (
                    <Alert severity="info">Este registro aún no se envía a revisión.</Alert>
                  )}
                </Stack>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <Typography variant="h2" sx={{ fontSize: 18, mb: 2 }}>
                  Historial
                </Typography>
                <Historial items={detalle.historial} />
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>

      {decision ? (
        <DialogoDecision
          tipo={decision}
          nombre={r.nombreActividad}
          onCerrar={() => setDecision(null)}
          onConfirmar={(comentario) => decidir('aprobar', comentario)}
        />
      ) : null}

      <Dialogo
        abierto={confirmarRegreso}
        titulo="¿Regresar a la secretaría?"
        ancho="sm"
        onCerrar={() => !regresando && setConfirmarRegreso(false)}
        acciones={
          <>
            <Button onClick={() => setConfirmarRegreso(false)} disabled={regresando}>
              Seguir revisando
            </Button>
            <Button color="error" variant="contained" loading={regresando} onClick={regresar}>
              Regresar
            </Button>
          </>
        }
      >
        <Typography sx={{ mb: 1.5 }}>
          {r.secretaria.nombre} recibirá «{r.nombreActividad}» con esto para corregir:
        </Typography>
        <Box
          sx={{
            p: 1.5,
            borderRadius: 1,
            bgcolor: '#F3F2EF',
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          {texto}
        </Box>
      </Dialogo>
    </>
  );
}

/** El reenvío (ENVIADO desde OBSERVADO) más reciente después de la observación dada, o null. */
function reenvioDe(historial, obs) {
  if (!obs) return null;
  return (
    [...(historial ?? [])]
      .filter((h) => h.estatusNuevo === 'ENVIADO' && h.estatusAnterior === 'OBSERVADO' && h.fecha >= obs.fecha)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null
  );
}

/** Texto del aviso "Es un reenvío" (null si el registro no se puede revisar o nunca se regresó). */
function textoReenvio(detalle) {
  if (!detalle || !sePuedeRevisar(detalle.registro.estatus)) return null;
  const obs = [...(detalle.historial ?? [])].reverse().find((h) => h.estatusNuevo === 'OBSERVADO');
  if (!obs) return null;
  const { total } = separar(obs.comentario);
  if (!total) {
    const pedido = obs.comentario ?? 'Sin comentario';
    return `Es un reenvío. Antes se pidió: «${pedido.length > 90 ? `${pedido.slice(0, 90)}…` : pedido}».`;
  }
  const respondidos = separar(reenvioDe(detalle.historial, obs)?.comentario).total;
  return (
    `Es un reenvío: revisa ${total === 1 ? 'la observación' : `las ${total} observaciones`} en «Observar».` +
    (respondidos ? ` La capturista respondió en ${respondidos === 1 ? '1 punto' : `${respondidos} puntos`}.` : '')
  );
}
