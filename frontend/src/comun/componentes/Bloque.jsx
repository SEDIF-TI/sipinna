import { useEffect } from 'react';
import { Card, CardContent, Stack, Typography } from '@mui/material';
import { bordeDe, numeroDe, useObservaciones } from '../observaciones';
import { AccionSeccion, ObservacionSeccion } from './ObservacionSeccion';

/**
 * Tarjeta con título (una sección del formato). Si el título empieza con número ("2. Objetivo…") y la pantalla
 * da observaciones (ObservacionesContext), la sección muestra el botón "Observar" (al revisar) o lo que pidió
 * el administrador (al corregir). Sin contexto se ve como siempre.
 */
export default function Bloque({ titulo, subtitulo, children }) {
  const ctx = useObservaciones();
  const seccion = numeroDe(titulo);
  const n = ctx && seccion ? seccion.n : null;
  const nombre = seccion?.nombre;
  const registrar = ctx?.registrarTitulo;
  useEffect(() => {
    if (n && registrar) registrar(n, nombre);
  }, [n, nombre, registrar]);
  const borde = n ? bordeDe(ctx, n) : undefined;

  return (
    <Card
      id={seccion ? `seccion-${seccion.n}` : undefined}
      sx={{
        scrollMarginTop: 96,
        ...(borde ? { borderColor: borde, borderWidth: 2 } : null),
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Typography variant="h3" component="h2" sx={{ flexGrow: 1 }}>
            {titulo}
          </Typography>
          {n ? <AccionSeccion n={n} /> : null}
        </Stack>
        {subtitulo ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitulo}
          </Typography>
        ) : null}
        <Stack spacing={2} sx={{ mt: 2 }}>
          {n ? <ObservacionSeccion n={n} /> : null}
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}
