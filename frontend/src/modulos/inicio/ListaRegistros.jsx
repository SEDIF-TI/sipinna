import { Link as RouterLink } from 'react-router';
import { Divider, List, ListItemButton, ListItemText } from '@mui/material';

/**
 * Lista corta de registros en las tarjetas del inicio; cada renglón abre su pantalla.
 * `clave` hace falta cuando se mezclan los dos programas (los ids pueden repetirse).
 */
export default function ListaRegistros({ registros, ruta, secundario, derecha, clave = (r) => r.id }) {
  return (
    <List disablePadding>
      {registros.map((r, i) => (
        <div key={clave(r)}>
          {i > 0 ? <Divider component="li" /> : null}
          <ListItemButton component={RouterLink} to={ruta(r)} sx={{ py: 1.5, px: 2.5, gap: 2 }}>
            <ListItemText
              primary={r.nombreActividad}
              secondary={secundario(r)}
              slotProps={{ primary: { noWrap: true, sx: { fontWeight: 600 } } }}
            />
            {derecha(r)}
          </ListItemButton>
        </div>
      ))}
    </List>
  );
}
