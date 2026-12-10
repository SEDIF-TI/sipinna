import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import UndoRounded from '@mui/icons-material/UndoRounded';
import { sePuedeRevisar } from '../../../comun/estatus';
import { formatearFecha } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import DialogoDecision from '../../../comun/componentes/DialogoDecision';
import Encabezado from '../../../comun/componentes/Encabezado';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import Historial from '../../../comun/componentes/Historial';
import { useSesion } from '../../auth/AuthContext';
import { seguimientoEspecialApi } from '../api';
import DetalleEspecial from '../DetalleEspecial';

export default function SeguimientoEspecialDetalleScreen() {
  const id = Number(useParams().id);
  const { token } = useSesion();
  const navegar = useNavigate();
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState(null);
  const [decision, setDecision] = useState(null);

  useEffect(() => {
    let cancelado = false;
    seguimientoEspecialApi
      .detalle(token, id)
      .then((d) => !cancelado && setDetalle(d))
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [id, token]);

  const volver = { texto: 'Bandeja del Programa Especial', a: '/seguimiento/especial' };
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
  const decidir = async (comentario) => {
    if (decision === 'aprobar') await seguimientoEspecialApi.aprobar(token, r.id, comentario || null);
    else await seguimientoEspecialApi.observar(token, r.id, comentario);
    navegar('/seguimiento/especial', {
      state: {
        mensaje:
          decision === 'aprobar'
            ? `Se aprobó «${r.nombreActividad}».`
            : `Se regresó «${r.nombreActividad}» a ${r.secretaria.nombre} con observaciones.`,
      },
    });
  };

  return (
    <>
      <Encabezado
        volver={volver}
        titulo={r.nombreActividad}
        subtitulo={`${r.secretaria.nombre} · capturó ${r.creadoPor} · enviado ${formatearFecha(r.fechaEnvio)}`}
        accion={<ChipEstatus estatus={r.estatus} revisor />}
      />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <DetalleEspecial registro={r} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 96 } }}>
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3">Decisión</Typography>
                  {sePuedeRevisar(r.estatus) ? (
                    <>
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
                      Se regresó a la secretaría. Volverá aquí cuando lo corrijan y lo reenvíen.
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
                <Typography variant="h3" sx={{ mb: 2 }}>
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
