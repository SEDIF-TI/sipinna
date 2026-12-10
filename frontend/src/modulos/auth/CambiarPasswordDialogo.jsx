import { useState } from 'react';
import { Alert, Button, Checkbox, FormControlLabel, TextField } from '@mui/material';
import { ApiError } from '../../comun/api/client';
import Dialogo from '../../comun/componentes/Dialogo';
import { useAuth } from './AuthContext';

// Mismas reglas que CambiarPasswordRequest.java (la confirmación solo la revisa el frontend).
const MIN = 8;
const MAX = 72;

/** Cambiar la contraseña con la sesión iniciada. Se abre desde el menú de la cuenta. */
export default function CambiarPasswordDialogo({ abierto, onCerrar, onCambiada }) {
  const { cambiarPassword } = useAuth();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cerrar = () => {
    setActual('');
    setNueva('');
    setConfirmar('');
    setErrores({});
    setErrorGeneral(null);
    onCerrar();
  };

  const guardar = async (e) => {
    e?.preventDefault();
    const err = {};
    if (!actual) err.passwordActual = 'Escribe tu contraseña actual.';
    if (nueva.length < MIN || nueva.length > MAX) err.nuevaPassword = `Debe tener entre ${MIN} y ${MAX} caracteres.`;
    else if (nueva === actual) err.nuevaPassword = 'Debe ser distinta a la actual.';
    if (nueva !== confirmar) err.confirmar = 'Las contraseñas no coinciden.';
    setErrores(err);
    if (Object.keys(err).length) return;

    setGuardando(true);
    setErrorGeneral(null);
    try {
      await cambiarPassword(actual, nueva);
      cerrar();
      onCambiada();
    } catch (ex) {
      // El backend responde 400 (no 401) si la actual es incorrecta, para no cerrar la sesión.
      if (ex instanceof ApiError && ex.detalles) setErrores(ex.detalles);
      else setErrorGeneral(ex.message);
    } finally {
      setGuardando(false);
    }
  };

  const campo = (etiqueta, valor, setValor, clave, autoComplete) => (
    <TextField
      label={etiqueta}
      type={mostrar ? 'text' : 'password'}
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      autoComplete={autoComplete}
      required
      error={!!errores[clave]}
      helperText={errores[clave]}
    />
  );

  return (
    <Dialogo
      abierto={abierto}
      titulo="Cambiar contraseña"
      ancho="xs"
      onCerrar={cerrar}
      acciones={
        <>
          <Button onClick={cerrar}>Cancelar</Button>
          <Button variant="contained" loading={guardando} onClick={guardar}>
            Guardar contraseña
          </Button>
        </>
      }
    >
      {campo('Contraseña actual', actual, setActual, 'passwordActual', 'current-password')}
      {campo('Nueva contraseña', nueva, setNueva, 'nuevaPassword', 'new-password')}
      {campo('Confirma la nueva contraseña', confirmar, setConfirmar, 'confirmar', 'new-password')}
      <FormControlLabel
        control={<Checkbox checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />}
        label="Mostrar contraseñas"
      />
      <Alert severity="info">
        Al cambiarla se cerrarán tus sesiones abiertas en otros equipos. En este seguirás dentro.
      </Alert>
      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}
    </Dialogo>
  );
}
