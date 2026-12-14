import { useState } from 'react';
import { Box, Button, IconButton, InputAdornment, Popover, Stack, TextField, Tooltip, Typography } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import { useObservaciones } from '../observaciones';

const AMBAR = { fondo: '#FFFBF0', borde: '#E8B54A', texto: '#6B4A00' };

/**
 * Encabezado de la sección.
 * - Administrador: «Observar»; si ya dejó una, la pastilla ámbar «Tu observación» que abre un globo con el texto,
 *   editar y quitar; en un reenvío, un globito gris con lo que pidió la vez anterior.
 * - Capturista: «Ver corrección» / «Corregido».
 * Nada queda fijo dentro de la sección: todo se lee en globos que se abren y se cierran.
 */
export function AccionSeccion({ n }) {
  const ctx = useObservaciones();
  if (ctx?.modo === 'corregir') return <BotonCorreccion n={n} />;
  if (ctx?.modo !== 'revisar' || ctx.editando === n) return null;
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
      {ctx.anteriores[n] && !ctx.obs[n] ? <BotonAnterior n={n} /> : null}
      {ctx.obs[n] ? (
        <BotonObservacion n={n} />
      ) : (
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          startIcon={<ChatBubbleOutlineRounded />}
          onClick={() => ctx.abrir(n)}
          aria-label={`Observar el punto ${n}`}
          sx={{ borderRadius: 999, borderColor: '#C9C5BF', color: 'text.primary' }}
        >
          Observar
        </Button>
      )}
    </Stack>
  );
}

/** Solo el cuadro para escribir; lo demás vive en los globos del encabezado. */
export function ObservacionSeccion({ n }) {
  const ctx = useObservaciones();
  if (ctx?.modo === 'revisar' && ctx.editando === n) return <Redactar n={n} inicial={ctx.obs[n] ?? ''} />;
  return null;
}

/** Globo con un texto (observación o corrección) y, opcionalmente, botones abajo. */
function Globo({ ancla, abierto, onCerrar, etiqueta, titulo, colorTitulo, texto, children }) {
  return (
    <Popover
      open={abierto && !!ancla}
      anchorEl={ancla}
      onClose={onCerrar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-label': etiqueta,
          sx: { mt: 1, p: 2, width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: '12px' },
        },
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600, color: colorTitulo }}>
        {titulo}
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.5, lineHeight: 1.55, overflowWrap: 'anywhere' }}>
        «{texto}»
      </Typography>
      {children ? (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', mt: 1 }}>
          {children}
        </Stack>
      ) : null}
    </Popover>
  );
}

/** Administrador: pastilla ámbar de la observación ya escrita; el globo trae editar y quitar. */
function BotonObservacion({ n }) {
  const ctx = useObservaciones();
  const [ancla, setAncla] = useState(null);
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button
        ref={setAncla}
        size="small"
        startIcon={<ChatBubbleOutlineRounded />}
        onClick={() => setAbierto(true)}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={`Ver tu observación del punto ${n}`}
        sx={{
          borderRadius: 999,
          px: 1.5,
          border: '1px solid',
          borderColor: AMBAR.borde,
          bgcolor: AMBAR.fondo,
          color: AMBAR.texto,
          '&:hover': { bgcolor: '#FDF1D8' },
        }}
      >
        Tu observación
      </Button>
      <Globo
        ancla={ancla}
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        etiqueta={`Tu observación del punto ${n}`}
        titulo="Tu observación"
        colorTitulo={AMBAR.texto}
        texto={ctx.obs[n]}
      >
        <Tooltip title="Editar">
          <IconButton
            size="small"
            aria-label={`Editar la observación del punto ${n}`}
            onClick={() => {
              setAbierto(false);
              ctx.abrir(n);
            }}
          >
            <EditOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Quitar">
          <IconButton
            size="small"
            aria-label={`Quitar la observación del punto ${n}`}
            onClick={() => {
              setAbierto(false);
              ctx.quitar(n);
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteOutlineRounded fontSize="small" />
          </IconButton>
        </Tooltip>
      </Globo>
    </>
  );
}

/** Administrador, en un reenvío: globito gris con lo que pidió la vez anterior en ese punto. */
function BotonAnterior({ n }) {
  const ctx = useObservaciones();
  const [ancla, setAncla] = useState(null);
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Tooltip title="Lo que pediste en la revisión anterior">
        <IconButton
          ref={setAncla}
          size="small"
          onClick={() => setAbierto(true)}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          aria-label={`Ver lo que pediste antes en el punto ${n}`}
          sx={{ border: '1px solid #D7D3CD', bgcolor: '#F3F2EF', color: '#4A4A48' }}
        >
          <HistoryRounded fontSize="small" />
        </IconButton>
      </Tooltip>
      <Globo
        ancla={ancla}
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        etiqueta={`Revisión anterior del punto ${n}`}
        titulo="En la revisión anterior pediste"
        colorTitulo="#4A4A48"
        texto={ctx.anteriores[n]}
      />
    </>
  );
}

/** Cuadro para escribir la observación de un punto (administrador). */
function Redactar({ n, inicial }) {
  const ctx = useObservaciones();
  const [texto, setTexto] = useState(inicial);
  const guardar = () => texto.trim() && ctx.guardar(n, texto.trim());
  return (
    <TextField
      autoFocus
      multiline
      minRows={1}
      maxRows={6}
      size="small"
      placeholder="¿Qué debe corregir en este punto?"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => {
        // Enter guarda; Shift+Enter hace un renglón nuevo; Esc cancela.
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          guardar();
        }
        if (e.key === 'Escape') ctx.cancelar();
      }}
      helperText="Enter guarda · Shift+Enter nuevo renglón · Esc cancela"
      slotProps={{
        htmlInput: { 'aria-label': `Observación del punto ${n}` },
        input: {
          endAdornment: (
            <InputAdornment position="end" sx={{ alignSelf: 'flex-end', mb: 0.5, gap: 0.5 }}>
              <Tooltip title="Cancelar (Esc)">
                <IconButton size="small" aria-label="Cancelar" onClick={ctx.cancelar}>
                  <CloseRounded fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Guardar (Enter)">
                <span>
                  <IconButton
                    size="small"
                    aria-label="Guardar observación"
                    disabled={!texto.trim()}
                    onClick={guardar}
                    sx={{
                      bgcolor: 'primary.main',
                      color: '#fff',
                      '&:hover': { bgcolor: 'primary.dark' },
                      '&.Mui-disabled': { bgcolor: '#E4E2DE', color: '#9A9893' },
                    }}
                  >
                    <CheckRounded fontSize="small" />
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

const ROJO = '#B3261E';
const VERDE = { fondo: '#EEF6F0', borde: '#9CCBA9', texto: '#1E6B34' };

/**
 * Capturista: pastilla en el encabezado de la sección, SOLO si ese punto tiene corrección.
 * Roja «Ver corrección» mientras falta; verde «Corregido» cuando la marca. Al darle clic abre un globo con lo
 * que pidió el administrador y «Ya lo corregí».
 */
function BotonCorreccion({ n }) {
  const ctx = useObservaciones();
  const [ancla, setAncla] = useState(null); // ref de callback: React la guarda en estado y se puede leer al dibujar
  if (!ctx.obs[n]) return null;
  const hecha = ctx.atendidas.includes(n);
  const i = ctx.orden.indexOf(n);
  const total = ctx.orden.length;
  const marcar = () => {
    ctx.alternar(n);
    if (!hecha) ctx.cerrar(); // recién corregida: solo se cierra el globo, la capturista sigue a su ritmo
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
        {hecha ? 'Corregido' : 'Ver corrección'}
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
            'aria-label': `Corrección del punto ${n}`,
            sx: { mt: 1, p: 2, width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: '12px' },
          },
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600, color: hecha ? VERDE.texto : '#8C1D18' }}>
          {hecha ? 'Ya la corregiste' : 'El administrador pidió'}
          {total > 1 ? ` · ${i + 1} de ${total}` : ''}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5, mb: 1.5, lineHeight: 1.55, overflowWrap: 'anywhere' }}>
          «{ctx.obs[n]}»
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            size="small"
            variant={hecha ? 'text' : 'contained'}
            color={hecha ? 'inherit' : 'success'}
            onClick={marcar}
          >
            {hecha ? 'Deshacer' : 'Ya lo corregí'}
          </Button>
        </Stack>
      </Popover>
    </>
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
