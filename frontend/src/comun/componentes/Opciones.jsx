import { FormControl, FormHelperText, FormLabel, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';

/**
 * Elegir UNA opción de pocas (estatus, trimestre, cobertura…) con botones.
 * Para catálogos largos usa <Selector>.
 * @param {{ etiqueta: string, opciones: { valor: string | number, texto: string }[], valor: any,
 *           onCambiar: (v: any) => void, error?: string, ayuda?: string, deshabilitado?: boolean, vacio?: string }} props
 */
export default function Opciones({ etiqueta, opciones, valor, onCambiar, error, ayuda, deshabilitado, vacio }) {
  return (
    <FormControl error={!!error} disabled={deshabilitado}>
      <FormLabel sx={{ fontSize: 14, fontWeight: 600, mb: 1, color: 'text.primary' }}>{etiqueta}</FormLabel>
      {opciones.length === 0 && vacio ? (
        <Typography variant="body2" color="text.secondary">
          {vacio}
        </Typography>
      ) : (
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={valor}
          // MUI manda null si se vuelve a picar la opción elegida: se ignora.
          onChange={(_, v) => v !== null && onCambiar(v)}
          disabled={deshabilitado}
          aria-label={etiqueta.replace(' *', '')}
          sx={{
            flexWrap: 'wrap',
            gap: 1,
            '& .MuiToggleButton-root': {
              borderRadius: '999px !important',
              border: '1px solid',
              borderColor: 'divider',
              px: 2,
            },
          }}
        >
          {opciones.map((o) => (
            <ToggleButton key={String(o.valor)} value={o.valor}>
              {o.texto}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
      {error || ayuda ? <FormHelperText sx={{ mx: 0 }}>{error ?? ayuda}</FormHelperText> : null}
    </FormControl>
  );
}
