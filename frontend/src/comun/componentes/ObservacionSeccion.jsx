import { useEffect, useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import { useObservaciones } from '../observaciones';
import { formatearFecha } from '../fechas';

const AMBAR = { fondo: '#FFFBF0', borde: '#E8B54A', texto: '#6B4A00' };

/**
 * Encabezado de la sección (`titulo`, p. ej. «1. Periodo», es el nombre del chat).
 * - Administrador: «Observar» abre la conversación del punto y ahí escribe lo que debe corregirse. Si ya escribió,
 *   el botón es la pastilla ámbar «Tu observación»; el punto azul avisa que la capturista contestó.
 * - Capturista: «Ver observación» / «Respondido», que abre la misma conversación.
 */
export function AccionSeccion({ n, titulo }) {
  const ctx = useObservaciones();
  if (ctx?.modo === 'corregir') return <BotonCorreccion n={n} titulo={titulo} />;
  if (ctx?.modo !== 'revisar') return null;
  return <BotonObservar n={n} titulo={titulo} />;
}

/**
 * Conversación de un punto, tipo chat: lo de `yo` a la derecha (guinda) y lo del otro a la izquierda (gris).
 * `pendientes`: mensajes de la capturista que aún no se envían (se van al reenviar); se pueden quitar.
 */
function Chat({ mensajes, yo, pendientes = [], piePendiente, onBorrar }) {
  const caja = useRef(null);
  const cuantos = mensajes.length + pendientes.length;
  useEffect(() => {
    if (caja.current) caja.current.scrollTop = caja.current.scrollHeight; // siempre al último mensaje
  }, [cuantos]);
  const quien = (m) => (m.de === yo ? 'Tú' : m.de === 'admin' ? 'Administrador' : (m.usuario ?? 'Capturista'));
  return (
    <Stack ref={caja} spacing={1.25} sx={{ maxHeight: 340, overflowY: 'auto', py: 0.5, pr: 0.5 }}>
      {mensajes.map((m, i) => (
        <Burbuja
          key={`${m.fecha}-${i}`}
          mia={m.de === yo}
          pie={`${quien(m)}${m.fecha ? ` · ${formatearFecha(m.fecha)}` : ''}`}
        >
          {m.texto}
        </Burbuja>
      ))}
      {pendientes.map((t, i) => (
        <Burbuja key={`p-${i}`} mia pendiente pie={piePendiente} onBorrar={() => onBorrar(i)}>
          {t}
        </Burbuja>
      ))}
    </Stack>
  );
}

function Burbuja({ mia, pendiente, pie, onBorrar, children }) {
  return (
    <Stack sx={{ alignItems: mia ? 'flex-end' : 'flex-start' }}>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', maxWidth: '88%' }}>
        {pendiente && onBorrar ? (
          <Tooltip title="Quitar este mensaje">
            <IconButton
              size="small"
              aria-label="Quitar este mensaje"
              onClick={onBorrar}
              sx={{ color: 'text.secondary' }}
            >
              <CloseRounded sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        ) : null}
        <Box
          sx={{
            px: 1.5,
            py: 1,
            fontSize: 14,
            lineHeight: 1.5,
            overflowWrap: 'anywhere',
            whiteSpace: 'pre-line',
            borderRadius: mia ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
            ...(pendiente
              ? { bgcolor: 'rgba(115,10,33,.06)', color: 'primary.main', border: '1px dashed rgba(115,10,33,.45)' }
              : mia
                ? { bgcolor: 'primary.main', color: '#fff' }
                : { bgcolor: '#F3F2EF', color: 'text.primary' }),
          }}
        >
          {children}
        </Box>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, px: 0.5 }}>
        {pie}
      </Typography>
    </Stack>
  );
}

/** Administrador: «Observar» / «Tu observación», con la conversación del punto y el cuadro para escribir. */
function BotonObservar({ n, titulo }) {
  const ctx = useObservaciones();
  const [ancla, setAncla] = useState(null);
  const [abierto, setAbierto] = useState(false);
  const pendiente = ctx.obs[n];
  const mensajes = ctx.hilos?.[n] ?? [];
  const respondio = !pendiente && !!ctx.respuestas?.[n];
  const enviar = (t) => ctx.guardar(n, pendiente ? `${pendiente} ${t}` : t);
  return (
    <>
      <Badge
        variant="dot"
        invisible={!respondio}
        sx={{ flexShrink: 0, '& .MuiBadge-dot': { bgcolor: '#1D4ED8', width: 10, height: 10, borderRadius: 5 } }}
      >
        <Button
          ref={setAncla}
          size="small"
          variant={pendiente ? 'text' : 'outlined'}
          color="inherit"
          startIcon={<ChatBubbleOutlineRounded />}
          onClick={() => setAbierto(true)}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          aria-label={
            pendiente
              ? `Ver tu observación de ${titulo}`
              : respondio
                ? `Observar ${titulo}; la capturista respondió`
                : `Observar ${titulo}`
          }
          sx={
            pendiente
              ? {
                  borderRadius: 999,
                  px: 1.5,
                  border: '1px solid',
                  borderColor: AMBAR.borde,
                  bgcolor: AMBAR.fondo,
                  color: AMBAR.texto,
                  '&:hover': { bgcolor: '#FDF1D8' },
                }
              : { borderRadius: 999, borderColor: '#C9C5BF', color: 'text.primary' }
          }
        >
          {pendiente ? 'Tu observación' : 'Observar'}
        </Button>
      </Badge>
      <Popover
        open={abierto && !!ancla}
        anchorEl={ancla}
        onClose={() => setAbierto(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': `Conversación de ${titulo}`,
            sx: { mt: 1, p: 2, width: 400, maxWidth: 'calc(100vw - 32px)', borderRadius: '14px' },
          },
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 700, mb: 1.25 }}>
          {titulo}
        </Typography>
        {mensajes.length || pendiente ? (
          <Chat
            yo="admin"
            mensajes={mensajes}
            pendientes={pendiente ? [pendiente] : []}
            piePendiente="Sin enviar · se envía al regresar el registro"
            onBorrar={() => ctx.quitar(n)}
          />
        ) : (
          <Typography variant="body2" color="text.secondary">
            Escribe qué debe corregirse en este punto.
          </Typography>
        )}
        <Box sx={{ mt: 1.5 }}>
          <CampoRespuesta etiqueta={`Observación de ${titulo}`} placeholder="Escribe un mensaje" onEnviar={enviar} />
        </Box>
      </Popover>
    </>
  );
}

const ROJO = '#B3261E';
// Por punto: con 7 puntos y sus títulos, el texto completo cabe en los 2000 caracteres del historial.
const MAX_RESPUESTA = 230;
const VERDE = { fondo: '#EEF6F0', borde: '#9CCBA9', texto: '#1E6B34' };

/**
 * Capturista: pastilla en el encabezado de la sección, SOLO si ese punto tiene corrección.
 * Roja «Ver observación» mientras falta; verde «Respondido» cuando ya contestó. Al darle clic abre un chat con la
 * conversación del punto (lo que pidió el administrador y lo que se le contestó antes) y un cuadro para escribir.
 * Los mensajes nuevos quedan «sin enviar» hasta que se reenvía el registro.
 */
function BotonCorreccion({ n, titulo }) {
  const ctx = useObservaciones();
  const [ancla, setAncla] = useState(null); // ref de callback: React la guarda en estado y se puede leer al dibujar
  if (!ctx.obs[n]) return null;
  const hecha = ctx.atendidas.includes(n);
  const i = ctx.orden.indexOf(n);
  const total = ctx.orden.length;
  const enviar = (texto) => {
    ctx.responder(n, texto);
    if (!hecha) ctx.alternar(n); // con su primer mensaje el punto queda como respondido
  };
  return (
    <>
      <Button
        ref={setAncla}
        size="small"
        onClick={() => ctx.abrir(n)}
        aria-haspopup="dialog"
        aria-expanded={ctx.abierta === n}
        startIcon={hecha ? <CheckRounded /> : <ChatBubbleOutlineRounded />}
        sx={
          hecha
            ? {
                flexShrink: 0,
                borderRadius: 999,
                px: 1.5,
                border: '1px solid',
                borderColor: VERDE.borde,
                bgcolor: VERDE.fondo,
                color: VERDE.texto,
                '&:hover': { bgcolor: '#E2F0E6' },
              }
            : {
                flexShrink: 0,
                borderRadius: 999,
                px: 1.75,
                bgcolor: ROJO,
                color: '#fff',
                boxShadow: '0 0 0 4px rgba(179,38,30,.15)',
                '&:hover': { bgcolor: '#951F18' },
              }
        }
      >
        {hecha ? 'Respondido' : 'Ver observación'}
      </Button>
      <Popover
        open={ctx.abierta === n && !!ancla}
        anchorEl={ancla}
        onClose={ctx.cerrar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': `Conversación de ${titulo}`,
            sx: { mt: 1, p: 2, width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: '12px' },
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', mb: 1.25 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, flexGrow: 1 }}>
            {titulo}
            {total > 1 ? ` · ${i + 1} de ${total}` : ''}
          </Typography>
          {hecha ? (
            <Typography variant="caption" sx={{ color: VERDE.texto, fontWeight: 600 }}>
              Respondido
            </Typography>
          ) : null}
        </Stack>
        <Chat
          yo="capturista"
          mensajes={ctx.hilos?.[n]?.length ? ctx.hilos[n] : [{ de: 'admin', texto: ctx.obs[n] }]}
          pendientes={ctx.respuestas[n] ?? []}
          piePendiente="Sin enviar · se envía al reenviar el registro"
          onBorrar={(k) => ctx.borrarRespuesta(n, k)}
        />
        <Box sx={{ mt: 1.5 }}>
          <CampoRespuesta etiqueta={`Tu respuesta en ${titulo}`} placeholder="Escribe un mensaje" onEnviar={enviar} />
        </Box>
      </Popover>
    </>
  );
}

/** Cuadro para contestar una observación, con su botón de enviar. Enter envía; Shift+Enter hace otro renglón. */
function CampoRespuesta({ etiqueta, placeholder, onEnviar }) {
  const [texto, setTexto] = useState('');
  const enviar = () => {
    if (!texto.trim()) return;
    onEnviar(texto.trim());
    setTexto('');
  };
  return (
    <TextField
      autoFocus
      multiline
      minRows={1}
      maxRows={5}
      size="small"
      fullWidth
      placeholder={placeholder}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          enviar();
        }
      }}
      slotProps={{
        htmlInput: { maxLength: MAX_RESPUESTA, 'aria-label': etiqueta },
        input: {
          endAdornment: (
            <InputAdornment position="end" sx={{ alignSelf: 'flex-end', mb: 0.5 }}>
              <Tooltip title="Enviar (Enter)">
                <span>
                  <IconButton
                    size="small"
                    aria-label="Enviar mensaje"
                    disabled={!texto.trim()}
                    onClick={enviar}
                    sx={{
                      bgcolor: 'primary.main',
                      color: '#fff',
                      '&:hover': { bgcolor: 'primary.dark' },
                      '&.Mui-disabled': { bgcolor: '#E4E2DE', color: '#9A9893' },
                    }}
                  >
                    <SendRounded fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

/**
 * Capturista: botón «Comentario general» en la barra de botones. Solo aparece si el registro trae un renglón
 * «General: …» (registros regresados antes de quitar el comentario general).
 */
export function NavegadorCorrecciones() {
  const ctx = useObservaciones();
  const [anclaGeneral, setAnclaGeneral] = useState(null);
  if (ctx?.modo !== 'corregir' || !ctx.general) return null;
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      {ctx.general ? (
        <>
          <Button size="small" color="inherit" onClick={(e) => setAnclaGeneral(e.currentTarget)}>
            Comentario general
          </Button>
          <Popover
            open={!!anclaGeneral}
            anchorEl={anclaGeneral}
            onClose={() => setAnclaGeneral(null)}
            anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
            transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            slotProps={{
              paper: { sx: { mb: 1, p: 2, width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: '12px' } },
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#8C1D18' }}>
              Comentario general del administrador
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              «{ctx.general}»
            </Typography>
          </Popover>
        </>
      ) : null}
    </Stack>
  );
}
