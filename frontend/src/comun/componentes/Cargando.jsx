import { Box, CircularProgress } from '@mui/material';

/** Indicador de carga centrado. */
export default function Cargando({ alto = 160 }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: alto }}>
      <CircularProgress aria-label="Cargando" />
    </Box>
  );
}
