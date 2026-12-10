import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { normalizar } from '../texto';

export function CajaGris({ children }) {
  return (
    <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: '#F3F2EF' }}>
      <Typography variant="body2">{children}</Typography>
    </Box>
  );
}

/** Buscar en el catálogo por clave ("1.2") o por palabra ("nutrición"). */
const filtrarClave = (items, { inputValue }) => {
  const q = normalizar(inputValue.trim());
  return q ? items.filter((e) => e.clave.startsWith(q) || normalizar(e.nombre).includes(q)) : items;
};

/** Autocomplete para estrategias y acciones puntuales: muestra clave + texto completo. */
export default function SelectorClave({ etiqueta, items, valor, onCambiar, deshabilitado, placeholder, error }) {
  return (
    <>
      <Autocomplete
        options={items}
        value={valor}
        onChange={(_, item) => onCambiar(item?.id ?? null)}
        getOptionLabel={(e) => `${e.clave} — ${e.nombre}`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        filterOptions={filtrarClave}
        disabled={deshabilitado}
        noOptionsText="Nada coincide"
        renderOption={({ key, ...props }, e) => (
          <Box
            component="li"
            key={key}
            {...props}
            sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start !important', py: '10px !important' }}
          >
            <Typography sx={{ fontWeight: 700, color: 'primary.main', minWidth: 48 }}>{e.clave}</Typography>
            <Box>
              <Typography variant="body2">{e.nombre}</Typography>
              {e.responsables ? (
                <Typography variant="caption" color="text.secondary">
                  Responsables: {e.responsables}
                </Typography>
              ) : null}
            </Box>
          </Box>
        )}
        renderInput={(p) => (
          <TextField {...p} label={etiqueta} placeholder={placeholder} error={!!error} helperText={error} />
        )}
      />
      {/* El texto completo, porque en el campo se corta */}
      {valor ? (
        <CajaGris>
          <b>{valor.clave}</b> {valor.nombre}
        </CajaGris>
      ) : null}
    </>
  );
}
