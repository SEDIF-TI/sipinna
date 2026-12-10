import { Autocomplete, TextField } from '@mui/material';
import { normalizar } from '../texto';

// Busca sin importar acentos ni mayúsculas: "tehuacan" encuentra "Tehuacán".
const filtrar = (opciones, { inputValue }) => {
  const q = normalizar(inputValue.trim());
  return q ? opciones.filter((o) => normalizar(o.texto).includes(q)) : opciones;
};

/**
 * Lista desplegable con buscador para catálogos largos. '' = todos.
 * @param {{ etiqueta: string, todos: string, opciones: { valor: string, texto: string }[], valor: string,
 *           onCambiar: (v: string) => void, deshabilitado?: boolean }} props
 */
export default function Selector({ etiqueta, todos, opciones, valor, onCambiar, deshabilitado }) {
  const actual = opciones.find((o) => o.valor === valor) ?? null;
  return (
    <Autocomplete
      options={opciones}
      value={actual}
      onChange={(_, o) => onCambiar(o?.valor ?? '')}
      getOptionLabel={(o) => o.texto}
      isOptionEqualToValue={(a, b) => a.valor === b.valor}
      filterOptions={filtrar}
      disabled={deshabilitado}
      noOptionsText="Sin coincidencias"
      size="small"
      renderInput={(p) => <TextField {...p} label={etiqueta} placeholder={todos} />}
      sx={{ minWidth: 200, flex: '1 1 220px' }}
    />
  );
}
