import { Box, Link, Stack, Typography } from '@mui/material';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import { Link as RouterLink } from 'react-router';

/**
 * Título de cada pantalla.
 * @param {{ titulo: string, subtitulo?: string, accion?: React.ReactNode, volver?: { texto: string, a: string } }} props
 */
export default function Encabezado({ titulo, subtitulo, accion, volver }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}
    >
      <Box sx={{ minWidth: 0 }}>
        {volver ? (
          <Link
            component={RouterLink}
            to={volver.a}
            underline="hover"
            sx={{ display: 'inline-flex', alignItems: 'center', fontWeight: 600, fontSize: 14, mb: 0.5 }}
          >
            <ChevronLeftRounded fontSize="small" />
            {volver.texto}
          </Link>
        ) : null}
        <Typography variant="h1">{titulo}</Typography>
        {subtitulo ? (
          <Typography variant="subtitle1" sx={{ mt: 0.5 }}>
            {subtitulo}
          </Typography>
        ) : null}
      </Box>
      {accion ? <Box sx={{ flexShrink: 0 }}>{accion}</Box> : null}
    </Stack>
  );
}
