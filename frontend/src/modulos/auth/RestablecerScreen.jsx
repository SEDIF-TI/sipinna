import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { Alert, Button, FormControlLabel, Checkbox, Link, Stack, TextField, Typography } from '@mui/material';
import TaskAltRounded from '@mui/icons-material/TaskAltRounded';
import { api, ApiError } from '../../comun/api/client';
import PantallaPublica from './PantallaPublica';

// Mismas reglas que RestablecerPasswordRequest.java
const MIN = 8;
const MAX = 72;

// El correo trae un enlace como /restablecer-password?token=XXXX.
// POST /api/auth/reset-password con ese token y la contraseña nueva.
export default function RestablecerScreen() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const token = params.get('token')?.trim() ?? '';
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(token ? null : 'El enlace no es válido. Pide uno nuevo.');
  const [tokenInvalido, setTokenInvalido] = useState(!token);
  const [listo, setListo] = useState(false);

  const guardar = async (e) => {
    e.preventDefault();
    if (nueva.length < MIN || nueva.length > MAX) {
      setError(`La contraseña debe tener entre ${MIN} y ${MAX} caracteres.`);
      return;
    }
    if (nueva !== confirmar) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token, nuevaPassword: nueva } });
      setListo(true);
    } catch (e) {
      if (e instanceof ApiError && e.detalles) setError(Object.values(e.detalles).join(' '));
      else {
        // 400 sin detalles = token inválido, ya usado o vencido.
        if (e instanceof ApiError && e.status === 400) setTokenInvalido(true);
        setError(e.message);
      }
    } finally {
      setEnviando(false);
    }
  };

  // replace: el token no se queda en el historial del navegador.
  const irALogin = () => navegar('/login', { replace: true });

  if (listo) {
    return (
      <PantallaPublica>
        <Stack spacing={2.5}>
          <TaskAltRounded color="success" sx={{ fontSize: 48, alignSelf: 'center' }} />
          <Typography variant="h1" sx={{ textAlign: 'center' }}>
            Contraseña actualizada
          </Typography>
          <Alert severity="success">Ya puedes iniciar sesión con tu nueva contraseña.</Alert>
          <Button variant="contained" size="large" onClick={irALogin}>
            Iniciar sesión
          </Button>
        </Stack>
      </PantallaPublica>
    );
  }

  const campo = (etiqueta, valor, setValor) => (
    <TextField
      label={etiqueta}
      type={mostrar ? 'text' : 'password'}
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      autoComplete="new-password"
      required
      disabled={tokenInvalido}
    />
  );

  return (
    <PantallaPublica>
      <Stack component="form" onSubmit={guardar} noValidate spacing={2.5}>
        <div>
          <Typography variant="h1">Crea una nueva contraseña</Typography>
          <Typography variant="subtitle1" sx={{ mt: 0.5 }}>
            Debe tener entre {MIN} y {MAX} caracteres.
          </Typography>
        </div>
        {campo('Nueva contraseña', nueva, setNueva)}
        {campo('Confirma la contraseña', confirmar, setConfirmar)}
        <FormControlLabel
          control={<Checkbox checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />}
          label="Mostrar contraseñas"
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        {tokenInvalido ? (
          <Button variant="contained" size="large" component={RouterLink} to="/recuperar" replace>
            Solicitar un enlace nuevo
          </Button>
        ) : (
          <Button type="submit" variant="contained" size="large" loading={enviando}>
            Guardar contraseña
          </Button>
        )}
        <Link component={RouterLink} to="/login" replace sx={{ textAlign: 'center', fontWeight: 600 }}>
          Volver a iniciar sesión
        </Link>
      </Stack>
    </PantallaPublica>
  );
}
