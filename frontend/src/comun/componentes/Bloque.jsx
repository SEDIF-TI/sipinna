import { Card, CardContent, Stack, Typography } from '@mui/material';

/** Tarjeta con título (una sección del formato). */
export default function Bloque({ titulo, subtitulo, children }) {
  return (
    <Card>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h3" component="h2">
          {titulo}
        </Typography>
        {subtitulo ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitulo}
          </Typography>
        ) : null}
        <Stack spacing={2} sx={{ mt: 2 }}>
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}
