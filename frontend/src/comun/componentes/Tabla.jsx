import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';

/**
 * Tabla a partir de una lista de columnas. En pantallas angostas se desplaza a los lados.
 *
 * @template T
 * @param {{
 *   columnas: { titulo: string, render: (fila: T) => React.ReactNode, alinear?: 'right', ancho?: number | string }[],
 *   filas: T[],
 *   clave: (fila: T) => string | number,
 *   atenuar?: (fila: T) => boolean,
 *   vacio?: React.ReactNode,
 *   anchoMinimo?: number,
 * }} props
 */
export default function Tabla({ columnas, filas, clave, atenuar, vacio, anchoMinimo = 720 }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table sx={{ minWidth: anchoMinimo }}>
        <TableHead>
          <TableRow>
            {columnas.map((c) => (
              <TableCell key={c.titulo} align={c.alinear} sx={{ width: c.ancho }}>
                {c.titulo}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {filas.length === 0 && vacio ? (
            <TableRow>
              <TableCell colSpan={columnas.length} sx={{ borderBottom: 0 }}>
                {vacio}
              </TableCell>
            </TableRow>
          ) : null}
          {filas.map((f) => (
            <TableRow
              key={clave(f)}
              hover
              sx={atenuar?.(f) ? { bgcolor: '#FAF9F7', '& td': { color: 'text.secondary' } } : undefined}
            >
              {columnas.map((c) => (
                <TableCell key={c.titulo} align={c.alinear}>
                  {c.render(f)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/** Texto principal arriba y uno secundario (gris) abajo, dentro de una celda. */
export function DosLineas({ principal, secundario }) {
  return (
    <>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {principal}
      </Typography>
      {secundario ? (
        <Typography variant="caption" color="text.secondary" component="div">
          {secundario}
        </Typography>
      ) : null}
    </>
  );
}
