import { useState } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';
import ExpandMoreOutlined from '@mui/icons-material/ExpandMoreOutlined';
import ExpandLessOutlined from '@mui/icons-material/ExpandLessOutlined';
import { ESTATUS } from '../estatus';
import { formatearFecha } from '../fechas';
import { separar } from '../observaciones';

const TEXTO_CAMBIO = {
  BORRADOR: 'Creó el registro',
  ENVIADO: 'Envió a revisión',
  EN_REVISION: 'Tomó para revisión',
  OBSERVADO: 'Regresó con observaciones',
  APROBADO: 'Aprobó el registro',
};

const COLORES = {
  observado: { fondo: '#FDE2E1', texto: '#8E1B1B', borde: '#F3B9B6' },
  normal: { fondo: '#F3F2EF', texto: 'text.secondary', borde: 'divider' },
};

/** Texto de la pastilla plegada: "6 observaciones" si el comentario viene por puntos. */
function textoPlegado(h) {
  if (h.estatusNuevo !== 'OBSERVADO') return 'Ver comentario';
  const { total, general } = separar(h.comentario);
  const n = total + (total && general ? 1 : 0);
  if (n === 1) return '1 observación';
  return n > 1 ? `${n} observaciones` : 'Ver observaciones';
}

/**
 * Historial de estatus, del más reciente al más antiguo, como línea de tiempo.
 * Los comentarios van en globos plegables: el más reciente sale abierto, los demás como pastilla.
 * Un clic en la pastilla abre el globo y un clic en el globo lo vuelve a ocultar.
 */
export default function Historial({ items }) {
  // Solo se guardan los que el usuario abrió o cerró a mano (por id), así al cambiar de registro
  // vuelve solo al estado inicial.
  const [manual, setManual] = useState({});
  const lista = [...items].sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!lista.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sin movimientos registrados.
      </Typography>
    );
  }

  const conComentario = lista.filter((h) => h.comentario);
  const idReciente = conComentario[0]?.id;
  const abierto = (h) => manual[h.id] ?? h.id === idReciente;
  const cambiar = (h, valor) => setManual((m) => ({ ...m, [h.id]: valor }));
  const todosAbiertos = conComentario.every(abierto);
  const cambiarTodos = () =>
    setManual((m) => ({ ...m, ...Object.fromEntries(conComentario.map((h) => [h.id, !todosAbiertos])) }));

  return (
    <Box>
      {conComentario.length > 1 ? (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: -0.5, mb: 1 }}>
          <Button size="small" onClick={cambiarTodos} sx={{ textTransform: 'none' }}>
            {todosAbiertos ? 'Cerrar todos' : 'Abrir todos'}
          </Button>
        </Box>
      ) : null}
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {lista.map((h, i) => {
          const reenvio = h.estatusNuevo === 'ENVIADO' && h.estatusAnterior === 'OBSERVADO';
          const e = ESTATUS[h.estatusNuevo];
          const c = h.estatusNuevo === 'OBSERVADO' ? COLORES.observado : COLORES.normal;
          return (
            <Box component="li" key={h.id} sx={{ display: 'flex', gap: 1.5 }}>
              <Stack sx={{ alignItems: 'center', width: 14 }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: e.color, mt: 0.5 }} />
                {i < lista.length - 1 ? <Box sx={{ flex: 1, width: 2, bgcolor: 'divider', my: 0.25 }} /> : null}
              </Stack>
              <Box sx={{ flex: 1, pb: 2, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {reenvio ? 'Reenvió corregido' : (TEXTO_CAMBIO[h.estatusNuevo] ?? e.texto)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {h.usuario} · {formatearFecha(h.fecha)}
                </Typography>
                {!h.comentario ? null : abierto(h) ? (
                  <ButtonBase
                    component="div"
                    onClick={() => cambiar(h, false)}
                    aria-expanded
                    aria-label="Ocultar comentario"
                    sx={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      mt: 0.75,
                      p: 1.25,
                      borderRadius: 1,
                      bgcolor: c.fondo,
                      cursor: 'pointer',
                    }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                      {h.comentario}
                    </Typography>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.25,
                        mt: 0.75,
                        color: 'text.secondary',
                        fontSize: 12,
                      }}
                    >
                      <ExpandLessOutlined sx={{ fontSize: 16 }} />
                      Ocultar
                    </Box>
                  </ButtonBase>
                ) : (
                  <Box>
                    <ButtonBase
                      onClick={() => cambiar(h, true)}
                      aria-expanded={false}
                      sx={{
                        mt: 0.75,
                        px: 1.25,
                        py: 0.5,
                        gap: 0.75,
                        borderRadius: 999,
                        fontSize: 13,
                        bgcolor: c.fondo,
                        color: c.texto,
                        border: 1,
                        borderColor: c.borde,
                      }}
                    >
                      <ChatBubbleOutlineOutlined sx={{ fontSize: 16 }} />
                      {textoPlegado(h)}
                      <ExpandMoreOutlined sx={{ fontSize: 18 }} />
                    </ButtonBase>
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
