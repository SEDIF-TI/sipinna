import { Children } from 'react';
import { Card, CardActionArea, CardContent, Grid, Typography } from '@mui/material';

/** Fila de tarjetas de resumen (4 por fila en escritorio, 2 en tablet, 1 en celular). */
export function Indicadores({ children }) {
  return (
    <Grid container spacing={2}>
      {/* Children.toArray aplana listas dentro de listas (tarjetas hechas con map + una suelta) y quita los null. */}
      {Children.toArray(children).map((hijo) => (
        <Grid key={hijo.key} size={{ xs: 12, sm: 6, md: 3 }}>
          {hijo}
        </Grid>
      ))}
    </Grid>
  );
}

/**
 * Tarjeta con un número grande. Si recibe onClick funciona como filtro.
 * Sin dato del backend muestra un guion.
 */
export function Indicador({ titulo, valor, color, nota, activo, onClick }) {
  const contenido = (
    <CardContent>
      <Typography variant="overline" color="text.secondary">
        {titulo}
      </Typography>
      <Typography sx={{ fontSize: 32, fontWeight: 700, lineHeight: 1.2, color: color ?? 'text.primary' }}>
        {valor == null ? '—' : valor.toLocaleString('es-MX')}
      </Typography>
      {nota ? (
        <Typography variant="caption" color="text.secondary">
          {nota}
        </Typography>
      ) : null}
    </CardContent>
  );
  return (
    <Card sx={{ height: '100%', borderColor: activo ? 'primary.main' : undefined, borderWidth: activo ? 2 : 1 }}>
      {onClick ? (
        <CardActionArea onClick={onClick} aria-pressed={!!activo} sx={{ height: '100%' }}>
          {contenido}
        </CardActionArea>
      ) : (
        contenido
      )}
    </Card>
  );
}
