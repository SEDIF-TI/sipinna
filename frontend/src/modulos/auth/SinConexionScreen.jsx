import { Button, Card, CardContent, Stack, Typography } from '@mui/material';
import CloudOffOutlined from '@mui/icons-material/CloudOffOutlined';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import { useAuth } from './AuthContext';

/** La sesión sigue guardada, pero el servidor no responde. El AuthProvider reintenta solo. */
export default function SinConexionScreen() {
  const { reintentar, cerrarSesion } = useAuth();
  return (
    <Stack sx={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ maxWidth: 460 }}>
        <CardContent>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', p: 2 }}>
            <CloudOffOutlined sx={{ fontSize: 48, color: 'text.secondary' }} />
            <Typography variant="h2">No se pudo conectar con el servidor</Typography>
            <Typography color="text.secondary" aria-live="polite">
              Tu sesión sigue guardada. Entrarás en cuanto el servidor responda; se vuelve a intentar cada pocos
              segundos.
            </Typography>
            <Stack direction="row" spacing={1.5}>
              <Button variant="outlined" color="secondary" onClick={cerrarSesion}>
                Cerrar sesión
              </Button>
              <Button variant="contained" startIcon={<RefreshRounded />} onClick={reintentar}>
                Reintentar
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
