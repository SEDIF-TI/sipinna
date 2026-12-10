import { Autocomplete, Chip, TextField } from '@mui/material';
import { normalizar } from '../texto';

const filtrar = (items, { inputValue }) => {
  const q = normalizar(inputValue.trim());
  return q ? items.filter((m) => normalizar(m.nombre).includes(q) || normalizar(m.clave ?? '') === q) : items;
};

/**
 * Elegir VARIOS elementos de un catálogo (municipios, dependencias) escribiendo para buscar.
 * Trabaja con ids: `seleccionados` es un arreglo de ids.
 */
export default function SelectorVarios({ etiqueta, items, seleccionados, onCambiar, deshabilitado, error, ayuda }) {
  const elegidos = items.filter((m) => seleccionados.includes(m.id));
  return (
    <Autocomplete
      multiple
      options={items}
      value={elegidos}
      onChange={(_, lista) => onCambiar(lista.map((m) => m.id))}
      getOptionLabel={(m) => m.nombre}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      filterOptions={filtrar}
      filterSelectedOptions
      disableCloseOnSelect
      disabled={deshabilitado}
      noOptionsText="Nada coincide"
      renderValue={(valores, getItemProps) =>
        valores.map((m, i) => {
          const { key, ...props } = getItemProps({ index: i });
          return <Chip key={key} label={m.nombre} size="small" color="primary" variant="outlined" {...props} />;
        })
      }
      renderInput={(p) => (
        <TextField
          {...p}
          label={`${etiqueta} (${elegidos.length})`}
          placeholder={deshabilitado ? '' : `Escribe para buscar entre ${items.length}`}
          error={!!error}
          helperText={error ?? ayuda}
        />
      )}
    />
  );
}
