import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  Alert,
  AlertTitle,
  Button,
  Card,
  CardContent,
  Grid,
  IconButton,
  Stack,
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
import { useSesion } from '../../modulos/auth/AuthContext';
import Cargando from './Cargando';
import DialogoDecision from './DialogoDecision';
import Encabezado from './Encabezado';
import { ChipEstatus } from './Estatus';
import Historial from './Historial';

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
  const [decision, setDecision] = useState(null); // 'aprobar' | 'observar' | null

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

  const decidir = async (comentario) => {
    if (decision === 'aprobar') await api.aprobar(token, r.id, comentario || null);
    else await api.observar(token, r.id, comentario);
    const hecho =
      decision === 'aprobar'
        ? `Se aprobó «${r.nombreActividad}».`
        : `Se regresó «${r.nombreActividad}» a ${r.secretaria.nombre} con observaciones.`;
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

      {revisable && observacionAnterior ? (
        <Alert severity="warning">
          <AlertTitle>Es un reenvío: antes se regresó con esta observación</AlertTitle>«
          {observacionAnterior.comentario ?? 'Sin comentario'}» — {observacionAnterior.usuario},{' '}
          {formatearFecha(observacionAnterior.fecha)}. Revisa que lo hayan corregido.
        </Alert>
      ) : null}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Detalle registro={r} />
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
                        Si todo está correcto, apruébalo. Si falta algo, regrésalo a la secretaría explicando qué debe
                        corregir.
                        {cola.length > 1 ? ' Al decidir se abre el siguiente pendiente.' : ''}
                      </Typography>
                      <Button
                        variant="contained"
                        color="success"
                        startIcon={<CheckCircleOutlineRounded />}
                        onClick={() => setDecision('aprobar')}
                      >
                        Aprobar
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={<UndoRounded />}
                        onClick={() => setDecision('observar')}
                      >
                        Regresar con observaciones
                      </Button>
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
          onConfirmar={decidir}
        />
      ) : null}
    </>
  );
}
