import { Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';

/**
 * Ventana modal con título, contenido y botones abajo.
 * @param {{ abierto: boolean, titulo: string, onCerrar: () => void, acciones: React.ReactNode,
 *           ancho?: 'xs' | 'sm' | 'md' | 'lg', children: React.ReactNode }} props
 */
export default function Dialogo({ abierto, titulo, onCerrar, acciones, ancho = 'sm', children }) {
  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth={ancho} fullWidth>
      <DialogTitle sx={{ pr: 7 }}>{titulo}</DialogTitle>
      <IconButton aria-label="Cerrar" onClick={onCerrar} sx={{ position: 'absolute', right: 12, top: 12 }}>
        <CloseRounded />
      </IconButton>
      <DialogContent dividers>
        <Stack spacing={2.5}>{children}</Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>{acciones}</DialogActions>
    </Dialog>
  );
}
