import { CircularProgress, Pagination, Stack, Typography } from '@mui/material';

const numero = (n) => n.toLocaleString('es-MX');

/**
 * "11–20 de 57 registros" y los botones de página.
 * `info` es el objeto `page` que manda el backend: { size, number, totalElements, totalPages } (number empieza en 0).
 */
export default function Paginador({ info, onIr, cargando, nombre = ['registro', 'registros'] }) {
  if (!info || info.totalElements === 0) return null;
  const desde = info.number * info.size + 1;
  const hasta = Math.min(desde + info.size - 1, info.totalElements);
  return (
    <Stack
      direction="row"
      sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, width: '100%' }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary" aria-live="polite">
          {info.totalPages <= 1
            ? `${numero(info.totalElements)} de ${numero(info.totalElements)} ${info.totalElements === 1 ? nombre[0] : nombre[1]}`
            : `${numero(desde)}–${numero(hasta)} de ${numero(info.totalElements)} ${nombre[1]}`}
        </Typography>
        {cargando ? <CircularProgress size={16} /> : null}
      </Stack>
      {info.totalPages > 1 ? (
        <Pagination
          count={info.totalPages}
          page={info.number + 1}
          onChange={(_, p) => onIr(p - 1)}
          disabled={cargando}
          color="primary"
          shape="rounded"
        />
      ) : null}
    </Stack>
  );
}
