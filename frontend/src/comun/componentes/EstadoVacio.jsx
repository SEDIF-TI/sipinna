import { Stack, Typography } from '@mui/material';

/** Mensaje centrado cuando una lista no tiene nada que mostrar. */
export default function EstadoVacio({ icono, titulo, texto }) {
  return (
    <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center', py: 6, px: 2, color: 'text.secondary' }}>
      {icono}
      <Typography variant="h4" color="text.primary">
        {titulo}
      </Typography>
      <Typography variant="body2" sx={{ maxWidth: 440 }}>
        {texto}
      </Typography>
    </Stack>
  );
}
