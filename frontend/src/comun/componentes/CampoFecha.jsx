import { TextField } from '@mui/material';

/**
 * Fecha con el calendario del navegador. El valor es AAAA-MM-DD (igual que el backend), '' si está vacío.
 * El navegador la MUESTRA como DD/MM/AAAA si está en español.
 * `chico`: misma altura que los filtros (TextField y Selector en size="small").
 */
export default function CampoFecha({ etiqueta, valor, onCambiar, minima, maxima, error, ayuda, deshabilitado, chico }) {
  return (
    <TextField
      type="date"
      size={chico ? 'small' : 'medium'}
      label={etiqueta}
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      disabled={deshabilitado}
      error={!!error}
      helperText={error ?? ayuda}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: minima ?? undefined, max: maxima ?? undefined } }}
    />
  );
}
