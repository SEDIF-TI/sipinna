import { Box, Paper, Stack, Typography } from '@mui/material';
import {
  DataGrid,
  GridFooterContainer,
  GridPagination,
  gridPaginationModelSelector,
  gridFilteredTopLevelRowCountSelector,
  gridRowCountSelector,
  useGridApiContext,
  useGridSelector,
} from '@mui/x-data-grid';
import { esES } from '@mui/x-data-grid/locales';

const numero = (n) => n.toLocaleString('es-MX');

// Semáforo: el color de la fila dice en qué va cada registro, sin leer la columna de estatus.
// Verde = aprobado, ámbar = esperando revisión, rojo = regresado con observaciones, sin color = borrador.
const SEMAFORO = {
  APROBADO: { fondo: 'rgba(30,123,52,.06)', borde: '#1E7B34' },
  ENVIADO: { fondo: 'rgba(196,140,0,.07)', borde: '#C48C00' },
  EN_REVISION: { fondo: 'rgba(196,140,0,.07)', borde: '#C48C00' },
  OBSERVADO: { fondo: 'rgba(179,38,30,.06)', borde: '#B3261E' },
};
const estilosSemaforo = Object.fromEntries(
  Object.entries(SEMAFORO).map(([estatus, { fondo, borde }]) => [
    `& .estatus-${estatus}`,
    {
      bgcolor: fondo,
      // Franja de color a la izquierda de la fila.
      '& .MuiDataGrid-cell:first-of-type': { boxShadow: `inset 4px 0 0 ${borde}` },
      '&:hover': { bgcolor: fondo, filter: 'brightness(.98)' },
    },
  ]),
);

/** Pie de la tabla: "3 de 3 registros" a la izquierda y la paginación a la derecha. */
function Pie({ nombre, pie }) {
  const apiRef = useGridApiContext();
  const visibles = useGridSelector(apiRef, gridFilteredTopLevelRowCountSelector);
  const total = useGridSelector(apiRef, gridRowCountSelector);
  const { pageSize } = useGridSelector(apiRef, gridPaginationModelSelector);
  // Paginado en el servidor: el pie lo pone la pantalla (Paginador), pero dentro del borde de la tabla.
  if (pie) return <GridFooterContainer sx={{ px: 2 }}>{pie}</GridFooterContainer>;
  return (
    <GridFooterContainer sx={{ px: 2, flexWrap: 'wrap' }}>
      <Typography variant="body2" color="text.secondary" aria-live="polite">
        {numero(visibles)} de {numero(total)} {total === 1 ? nombre[0] : nombre[1]}
      </Typography>
      {/* "Filas por página" y flechas solo cuando no cabe todo en una página. */}
      {visibles > pageSize ? <GridPagination /> : null}
    </GridFooterContainer>
  );
}

/**
 * Tabla común de todo el sistema (MUI X DataGrid). Se usa igual que antes: una lista de columnas
 * con `render`. Lo nuevo es opcional:
 * - `valor` en una columna: el dato con el que se ordena y se busca (sin él, la columna no se ordena).
 * - `estatus`: pinta la fila con el semáforo.
 * - `buscador`: barra de búsqueda rápida arriba.
 * - `paginadoServidor`: la pantalla ya pagina con el backend (usa su <Paginador> abajo), así que la tabla no pone pie.
 *
 * @template T
 * @param {{
 *   columnas: { titulo: string, render: (fila: T) => React.ReactNode, valor?: (fila: T) => string | number,
 *               alinear?: 'right', ancho?: number | string, flex?: number }[],
 *   filas: T[],
 *   clave: (fila: T) => string | number,
 *   atenuar?: (fila: T) => boolean,
 *   estatus?: (fila: T) => string,
 *   vacio?: React.ReactNode,
 *   anchoMinimo?: number,
 *   buscador?: boolean,
 *   paginadoServidor?: boolean,
 *   porPagina?: number,
 *   nombre?: [string, string],
 *   cargando?: boolean,
 *   pie?: React.ReactNode,
 * }} props
 */
export default function Tabla({
  columnas,
  filas,
  clave,
  atenuar,
  estatus,
  vacio,
  anchoMinimo = 720,
  buscador = false,
  paginadoServidor = false,
  porPagina = 25,
  nombre = ['registro', 'registros'],
  cargando = false,
  pie = null,
}) {
  const columns = columnas.map((c, i) => ({
    field: `c${i}`,
    headerName: c.titulo,
    // Ancho fijo si lo trae; si no, se reparten el espacio.
    ...(typeof c.ancho === 'number' ? { width: c.ancho } : { flex: c.flex ?? 1, minWidth: 110 }),
    align: c.alinear ?? 'left',
    headerAlign: c.alinear ?? 'left',
    sortable: !!c.valor,
    filterable: !!c.valor,
    disableColumnMenu: !c.valor,
    valueGetter: c.valor ? (_, fila) => c.valor(fila) : () => '',
    renderCell: ({ row }) => c.render(row),
  }));

  return (
    <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
      <Box sx={{ minWidth: anchoMinimo }}>
        <DataGrid
          rows={filas}
          columns={columns}
          getRowId={clave}
          loading={cargando}
          autoHeight
          getRowHeight={() => 'auto'}
          disableRowSelectionOnClick
          disableColumnSelector
          // El menú de cada columna solo ordena (Ascendente / Descendente): sin filtros ni ocultar columnas.
          disableColumnFilter
          localeText={esES.components.MuiDataGrid.defaultProps.localeText}
          hideFooter={paginadoServidor && !pie}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{ pagination: { paginationModel: { pageSize: porPagina } } }}
          showToolbar={buscador}
          getRowClassName={({ row }) =>
            [estatus ? `estatus-${estatus(row)}` : '', atenuar?.(row) ? 'atenuada' : ''].join(' ')
          }
          slots={{
            footer: Pie,
            noRowsOverlay: () => <Stack sx={{ height: '100%', justifyContent: 'center', p: 2 }}>{vacio ?? null}</Stack>,
            noResultsOverlay: () => (
              <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center', p: 2 }}>
                <Typography color="text.secondary">Ningún registro coincide con la búsqueda.</Typography>
              </Stack>
            ),
          }}
          slotProps={{
            footer: { nombre, pie },
            // Sin «Ocultar columna» ni «Administrar columnas» en el menú de cada columna.
            columnMenu: { slots: { columnMenuColumnsItem: null } },
            toolbar: {
              showQuickFilter: true,
              csvOptions: { disableToolbarButton: true },
              printOptions: { disableToolbarButton: true },
              quickFilterProps: { debounceMs: 250 },
            },
          }}
          sx={{
            border: 0,
            // Líneas entre filas un poco más marcadas que las de MUI (casi no se veían).
            '--DataGrid-rowBorderColor': '#D3CFC8',
            '& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader': { borderBottomColor: '#C9C4BC' },
            '--DataGrid-overlayHeight': vacio ? '240px' : '120px',
            '& .MuiDataGrid-columnHeaders': { bgcolor: '#FAF9F7' },
            '& .MuiDataGrid-columnHeaderTitle': {
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'text.secondary',
            },
            '& .MuiDataGrid-cell': { py: 1.5, display: 'flex', alignItems: 'center', lineHeight: 1.4 },
            '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within': { outline: 'none' },
            '& .atenuada .MuiDataGrid-cell': { color: 'text.secondary' },
            ...estilosSemaforo,
          }}
        />
      </Box>
    </Paper>
  );
}

/** Texto principal arriba y uno secundario (gris) abajo, dentro de una celda. */
export function DosLineas({ principal, secundario }) {
  return (
    <div>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {principal}
      </Typography>
      {secundario ? (
        <Typography variant="caption" color="text.secondary" component="div">
          {secundario}
        </Typography>
      ) : null}
    </div>
  );
}
