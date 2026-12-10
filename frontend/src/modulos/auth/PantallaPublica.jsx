import { Box, Stack, Typography } from '@mui/material';
import isotipo from '../../assets/isotipo-sipinna.png';
import logoPuebla from '../../assets/logo-puebla.png';
import logoFamilias from '../../assets/logo-familias-dif.png';

/**
 * Marco de las pantallas sin sesión (login, recuperar, restablecer).
 * Escritorio: panel guinda con el isotipo a la izquierda y el formulario a la derecha.
 * Celular: solo el formulario, con el isotipo chico arriba.
 */
export default function PantallaPublica({ children }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 6fr' } }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 3,
          p: 6,
          color: '#fff',
          background: 'linear-gradient(160deg, #8A1430 0%, #730A21 45%, #4F0616 100%)',
        }}
      >
        <Box sx={{ bgcolor: '#fff', borderRadius: '50%', p: 2.5, boxShadow: '0 12px 32px rgba(0,0,0,.25)' }}>
          <Box component="img" src={isotipo} alt="" sx={{ width: 150, height: 150, display: 'block' }} />
        </Box>
        <Typography sx={{ fontSize: 44, fontWeight: 700, letterSpacing: '0.08em' }}>SIPINNA</Typography>
        <Typography sx={{ maxWidth: 380, textAlign: 'center', opacity: 0.9, lineHeight: 1.6 }}>
          Sistema de seguimiento de las acciones de las dependencias a favor de niñas, niños y adolescentes de Puebla.
        </Typography>
      </Box>

      <Stack sx={{ bgcolor: 'background.paper', px: { xs: 3, sm: 6 }, py: 4, minHeight: '100vh' }}>
        <Stack
          direction="row"
          spacing={3}
          sx={{ alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', rowGap: 2 }}
        >
          <Box
            component="img"
            src={logoPuebla}
            alt="Puebla, Gobierno del Estado 2024-2030"
            sx={{ height: { xs: 56, sm: 72 } }}
          />
          <Box sx={{ width: '1px', height: 48, bgcolor: 'divider', display: { xs: 'none', sm: 'block' } }} />
          <Box
            component="img"
            src={logoFamilias}
            alt="Familias, Sistema Estatal DIF"
            sx={{ height: { xs: 40, sm: 50 } }}
          />
        </Stack>

        <Box sx={{ flexGrow: 1, display: 'grid', placeItems: 'center', py: 4 }}>
          <Box sx={{ width: '100%', maxWidth: 400 }}>
            <Box
              component="img"
              src={isotipo}
              alt=""
              sx={{ display: { xs: 'block', md: 'none' }, width: 72, mx: 'auto', mb: 2 }}
            />
            {children}
          </Box>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          Sistema Estatal DIF Puebla · Gobierno del Estado de Puebla 2024–2030
        </Typography>
      </Stack>
    </Box>
  );
}
