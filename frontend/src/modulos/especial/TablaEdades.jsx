import {
  Box,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { teclasRejilla } from '../../comun/formulario';
import { EDADES_EXACTAS, gruposDeEdad, totalEdades } from './api';

/**
 * NNA beneficiados por edad exacta (0 a 17) y sexo, como en el formato oficial.
 * Sin `onCambiar` es solo lectura.
 */
export default function TablaEdades({ valores, onCambiar, deshabilitado }) {
  const editable = !!onCambiar && !deshabilitado;
  const cambiar = (sexo, edad, texto) => {
    const n = parseInt(texto.replace(/\D/g, ''), 10);
    const lista = [...valores[sexo]];
    lista[edad] = Number.isFinite(n) ? n : 0;
    onCambiar({ ...valores, [sexo]: lista });
  };
  const celda = (sexo, edad) =>
    onCambiar ? (
      <TextField
        size="small"
        value={String(valores[sexo][edad])}
        onChange={(e) => cambiar(sexo, edad, e.target.value)}
        onFocus={(e) => e.target.select()}
        disabled={!editable}
        slotProps={{
          htmlInput: {
            onKeyDown: teclasRejilla,
            'data-r': edad,
            'data-c': sexo === 'mujeres' ? 0 : 1,
            maxLength: 6,
            inputMode: 'numeric',
            'aria-label': `${sexo === 'mujeres' ? 'Mujeres' : 'Hombres'} de ${edad} años`,
            style: { textAlign: 'right', padding: '6px 10px' },
          },
        }}
      />
    ) : (
      valores[sexo][edad].toLocaleString('es-MX')
    );

  // Dos tablas lado a lado: 0–8 y 9–17 años, para que no quede una lista de 18 renglones.
  const mitad = (edades) => (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Edad</TableCell>
          <TableCell align="right">Mujeres</TableCell>
          <TableCell align="right">Hombres</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {edades.map((edad) => (
          <TableRow key={edad}>
            <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
              {edad === 1 ? '1 año' : `${edad} años`}
            </TableCell>
            <TableCell align="right" sx={{ width: 120 }}>
              {celda('mujeres', edad)}
            </TableCell>
            <TableCell align="right" sx={{ width: 120 }}>
              {celda('hombres', edad)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <Stack spacing={2}>
      {/* Enter baja por la columna (0, 1, 2… años); las flechas mueven en las 4 direcciones. */}
      <Grid container spacing={3} data-rejilla data-enter="abajo">
        <Grid size={{ xs: 12, md: 6 }}>{mitad(EDADES_EXACTAS.slice(0, 9))}</Grid>
        <Grid size={{ xs: 12, md: 6 }}>{mitad(EDADES_EXACTAS.slice(9))}</Grid>
      </Grid>
      {/* Subtotales en los 4 grupos que usa el formato oficial */}
      <Grid container spacing={1.5}>
        {gruposDeEdad(valores).map((g) => (
          <Grid key={g.clave} size={{ xs: 6, md: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: '#F3F2EF' }}>
              <Typography variant="caption" color="text.secondary">
                {g.nombre}
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>{g.nna.toLocaleString('es-MX')}</Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end', alignItems: 'baseline' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Total de NNA beneficiados
        </Typography>
        <Typography sx={{ fontSize: 26, fontWeight: 700, color: 'primary.main' }}>
          {totalEdades(valores).toLocaleString('es-MX')}
        </Typography>
      </Stack>
    </Stack>
  );
}
