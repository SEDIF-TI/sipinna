import { Alert, Button, Typography } from '@mui/material';
import Dialogo from './Dialogo';

/**
 * Lo que se ve de useProtegerCaptura:
 * - Aviso "Recuperar lo que estabas capturando" si quedó una copia local sin guardar.
 * - Diálogo "¿Salir sin guardar?" cuando se intenta salir con cambios.
 */
export function AvisoCopia({ copia, onRecuperar, onDescartar }) {
  if (!copia) return null;
  const cuando = new Date(copia.fecha).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <Alert
      severity="info"
      action={
        <>
          <Button color="inherit" size="small" onClick={onDescartar}>
            Descartar
          </Button>
          <Button color="inherit" size="small" variant="outlined" onClick={onRecuperar}>
            Recuperar
          </Button>
        </>
      }
    >
      Quedó una captura sin guardar de este registro ({cuando}). ¿Quieres recuperarla?
    </Alert>
  );
}

export function DialogoSalir({ blocker, onDescartar }) {
  const abierto = blocker.state === 'blocked';
  return (
    <Dialogo
      abierto={abierto}
      titulo="¿Salir sin guardar?"
      ancho="xs"
      onCerrar={() => blocker.reset?.()}
      acciones={
        <>
          <Button onClick={() => blocker.reset?.()}>Seguir capturando</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              onDescartar();
              blocker.proceed?.();
            }}
          >
            Salir sin guardar
          </Button>
        </>
      }
    >
      <Typography>Tienes cambios que no has guardado. Si sales ahora, se pierden.</Typography>
    </Dialogo>
  );
}
