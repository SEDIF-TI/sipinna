import { Children } from 'react';
import { Box } from '@mui/material';

/**
 * Acomoda los filtros en una cuadrícula: en pantalla grande van todos en un solo renglón (una columna por
 * filtro); en tablet, 3 por renglón; en celular, 2 o 1. Así ningún filtro queda solo y estirado abajo.
 */
export default function FiltrosEnFila({ children }) {
  const n = Children.toArray(children).length; // los filtros ocultos (null) no cuentan
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(3, minmax(0, 1fr))',
          lg: `repeat(${n}, minmax(0, 1fr))`,
        },
        // El Selector trae un ancho mínimo para cuando va suelto; dentro de la cuadrícula manda la columna.
        '& > *': { minWidth: '0 !important' },
      }}
    >
      {children}
    </Box>
  );
}
