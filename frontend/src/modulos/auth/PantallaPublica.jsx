import { Box, Paper, Stack, Typography } from '@mui/material';
import isotipo from '../../assets/isotipo-sipinna.png';
import logoPuebla from '../../assets/logo-puebla.png';
import logoFamilias from '../../assets/logo-familias-dif.png';

/**
 * Marco de las pantallas sin sesión (login, recuperar, restablecer).
 * Logos institucionales arriba, una tarjeta centrada con el isotipo y el formulario, y el pie.
 * Es una sola columna, así que se ve igual en escritorio y en celular.
 */
export default function PantallaPublica({ children }) {
  return (
    <Stack
      sx={{
        minHeight: '100vh',
        alignItems: 'center',
        gap: 3,
        px: { xs: 2, sm: 3 },
        pt: { xs: 3, sm: 4 },
        pb: 3,
        bgcolor: 'background.default',
      }}
    >
      <Stack
        direction="row"
        spacing={3.5}
        sx={{ alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', rowGap: 2 }}
      >
        <Box
          component="img"
          src={logoPuebla}
          alt="Puebla, Gobierno del Estado 2024-2030"
          sx={{ height: { xs: 44, sm: 52 } }}
        />
        <Box sx={{ width: '1px', height: 44, bgcolor: 'divider', display: { xs: 'none', sm: 'block' } }} />
        <Box
          component="img"
          src={logoFamilias}
          alt="Familias, Sistema Estatal DIF"
          sx={{ height: { xs: 34, sm: 40 } }}
        />
      </Stack>

      <Box sx={{ flexGrow: 1, width: '100%', display: 'grid', placeItems: 'center' }}>
        <Paper
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 460, // ancho máximo, no fijo: en un celular de 390 px la tarjeta se encoge sola
            boxSizing: 'border-box',
            px: { xs: 3, sm: 5 },
            pt: 4,
            pb: 3.5,
            borderRadius: '24px',
            // Dos sombras: una fina que define el borde y una amplia y suave que la separa del fondo.
            boxShadow: '0 1px 2px rgba(0,0,0,.04), 0 12px 40px rgba(64,64,63,.10)',
            animation: 'sube 420ms cubic-bezier(.2,.8,.2,1) both',
            '@keyframes sube': {
              from: { opacity: 0, transform: 'translateY(12px) scale(.985)' },
              to: { opacity: 1, transform: 'none' },
            },
            '@keyframes aparece': { from: { opacity: 0 }, to: { opacity: 1 } },
            // Quien pidió menos movimiento en su sistema solo ve un fundido.
            '@media (prefers-reduced-motion: reduce)': { animation: 'aparece 200ms ease both' },
          }}
        >
          <Stack sx={{ alignItems: 'center', gap: 0.75, mb: 2.5 }}>
            <Box
              component="img"
              src={isotipo}
              alt="Isotipo de SIPINNA"
              sx={{ width: 96, height: 96, display: 'block' }}
            />
            <Typography sx={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', color: 'primary.main' }}>
              SIPINNA
            </Typography>
          </Stack>
          {children}
        </Paper>
      </Box>

      {/* El año sale del reloj del navegador: en 2027 dirá 2027 sin tocar el código. */}
      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
        © {new Date().getFullYear()} Desarrollado por el Departamento de Soporte Técnico
      </Typography>
    </Stack>
  );
}
