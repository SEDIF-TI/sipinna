import { Box, Stack, Typography } from '@mui/material';
import { ESTATUS } from '../estatus';
import { formatearFecha } from '../fechas';

const TEXTO_CAMBIO = {
  BORRADOR: 'Creó el registro',
  ENVIADO: 'Envió a revisión',
  EN_REVISION: 'Tomó para revisión',
  OBSERVADO: 'Regresó con observaciones',
  APROBADO: 'Aprobó el registro',
};

/** Historial de estatus, del más reciente al más antiguo, como línea de tiempo. */
export default function Historial({ items }) {
  const lista = [...items].sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!lista.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sin movimientos registrados.
      </Typography>
    );
  }
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {lista.map((h, i) => {
        const reenvio = h.estatusNuevo === 'ENVIADO' && h.estatusAnterior === 'OBSERVADO';
        const e = ESTATUS[h.estatusNuevo];
        return (
          <Box component="li" key={h.id} sx={{ display: 'flex', gap: 1.5 }}>
            <Stack sx={{ alignItems: 'center', width: 14 }}>
              <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: e.color, mt: 0.5 }} />
              {i < lista.length - 1 ? <Box sx={{ flex: 1, width: 2, bgcolor: 'divider', my: 0.25 }} /> : null}
            </Stack>
            <Box sx={{ flex: 1, pb: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {reenvio ? 'Reenvió corregido' : (TEXTO_CAMBIO[h.estatusNuevo] ?? e.texto)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {h.usuario} · {formatearFecha(h.fecha)}
              </Typography>
              {h.comentario ? (
                <Box
                  sx={{
                    mt: 0.75,
                    p: 1.25,
                    borderRadius: 1,
                    bgcolor: h.estatusNuevo === 'OBSERVADO' ? '#FDE2E1' : '#F3F2EF',
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                    {h.comentario}
                  </Typography>
                </Box>
              ) : null}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
