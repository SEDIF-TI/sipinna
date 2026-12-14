import { useEffect, useRef } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import SendRounded from '@mui/icons-material/SendRounded';
import { ALTO_PIE } from '../layout';

// Texto que solo se ve en pantallas medianas o grandes (en celular se acortan los botones).
const SoloGrande = ({ children }) => (
  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
    {children}
  </Box>
);

/**
 * Barra de botones de los formularios de captura. Se queda pegada abajo, ENCIMA del pie fijo, mientras se
 * llena el formulario. Atajos: Ctrl+S guarda el borrador y Ctrl+Enter envía.
 */
export default function BarraAcciones({
  estado,
  editable,
  onVolver,
  guardando,
  deshabilitado,
  onGuardar,
  onEnviar,
  textoEnviar,
  extra = null,
}) {
  // Le dice a la gota de avisos cuánto mide esta barra, para que salga encima y no tape los botones.
  const barra = useRef(null);
  useEffect(() => {
    const el = barra.current;
    if (!el) return;
    const raiz = document.documentElement.style;
    const medir = () => raiz.setProperty('--sipinna-barra', `${el.offsetHeight + 12}px`);
    medir();
    const observador = new ResizeObserver(medir); // cambia al pasar a dos renglones o al celular
    observador.observe(el);
    return () => {
      observador.disconnect();
      raiz.removeProperty('--sipinna-barra');
    };
  }, []);

  useEffect(() => {
    if (!editable || deshabilitado) return;
    const alTeclear = (e) => {
      if (!(e.ctrlKey || e.metaKey) || guardando) return;
      if (e.key.toLowerCase() === 's') {
        e.preventDefault(); // si no, el navegador abre "Guardar página como…"
        onGuardar();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onEnviar();
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [editable, deshabilitado, guardando, onGuardar, onEnviar]);

  return (
    <Paper
      ref={barra}
      variant="outlined"
      sx={{
        position: 'sticky',
        bottom: ALTO_PIE + 12,
        p: { xs: 1.25, sm: 2 },
        display: 'flex',
        flexWrap: 'wrap',
        gap: { xs: 1, sm: 1.5 },
        alignItems: 'center',
        zIndex: 2,
        boxShadow: '0 4px 24px rgba(0,0,0,.08)',
      }}
    >
      {/* extra: lo que la pantalla quiera poner a la izquierda (p. ej. las correcciones pendientes). */}
      {extra}
      <Typography
        variant="body2"
        color="text.secondary"
        role="status"
        sx={{
          flexGrow: 1,
          flexBasis: { xs: '100%', sm: 'auto' },
          display: { xs: estado ? 'block' : 'none', sm: 'block' },
        }}
      >
        {estado}
        {editable && !extra ? (
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, ml: estado ? 1.5 : 0, opacity: 0.75 }}>
            Ctrl+S guarda · Ctrl+Enter envía
          </Box>
        ) : null}
      </Typography>
      <Button onClick={onVolver} sx={{ flex: { xs: editable ? '0 0 auto' : 1, sm: 'none' } }}>
        {editable ? 'Cancelar' : 'Volver'}
      </Button>
      {editable ? (
        <>
          <Button
            variant="outlined"
            loading={guardando === 'borrador'}
            disabled={deshabilitado}
            onClick={onGuardar}
            sx={{ flex: { xs: 1, sm: 'none' } }}
          >
            Guardar<SoloGrande>&nbsp;borrador</SoloGrande>
          </Button>
          <Button
            variant="contained"
            endIcon={<SendRounded />}
            disabled={!!guardando || deshabilitado}
            onClick={onEnviar}
            sx={{ flex: { xs: 1, sm: 'none' } }}
          >
            {textoEnviar.replace(' a revisión', '')}
            <SoloGrande>&nbsp;a revisión</SoloGrande>
          </Button>
        </>
      ) : null}
    </Paper>
  );
}
