import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import MarkEmailReadOutlined from '@mui/icons-material/MarkEmailReadOutlined';
import { api, ApiError } from '../../comun/api/client';
import PantallaPublica from './PantallaPublica';

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/forgot-password. El backend responde lo mismo exista o no
// el correo, para no revelar qué correos están registrados.
export default function RecuperarScreen() {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    const valor = correo.trim();
    if (!CORREO_VALIDO.test(valor)) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      const r = await api('/api/auth/forgot-password', { method: 'POST', body: { correo: valor } });
      setMensaje(r.mensaje);
    } catch (e) {
      setError(e instanceof ApiError && e.detalles ? Object.values(e.detalles).join(' ') : e.message);
    } finally {
      setEnviando(false);
    }
  };

  const volver = (
    <Link component={RouterLink} to="/login" sx={{ textAlign: 'center', fontWeight: 600 }}>
      Volver a iniciar sesión
    </Link>
  );

  if (mensaje) {
    return (
      <PantallaPublica>
        <Stack spacing={2.5} sx={{ alignItems: 'stretch' }}>
          <MarkEmailReadOutlined color="success" sx={{ fontSize: 48, alignSelf: 'center' }} />
          <Typography variant="h1" sx={{ textAlign: 'center' }}>
            Revisa tu correo
          </Typography>
          <Alert severity="success">{mensaje}</Alert>
          <Button variant="outlined" onClick={() => setMensaje(null)}>
            No me llegó: reenviar enlace
          </Button>
          {volver}
        </Stack>
      </PantallaPublica>
    );
  }

  return (
    <PantallaPublica>
      <Stack component="form" onSubmit={enviar} noValidate spacing={2.5}>
        <div>
          <Typography variant="h1">¿Olvidaste tu contraseña?</Typography>
          <Typography variant="subtitle1" sx={{ mt: 0.5 }}>
            Escribe el correo con el que te registraste y te enviaremos un enlace para crear una nueva.
          </Typography>
        </div>
        <TextField
          label="Correo electrónico"
          type="email"
          placeholder="ejemplo@correo.gob.mx"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          autoComplete="email"
          autoFocus
          required
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button type="submit" variant="contained" size="large" loading={enviando}>
          Enviar enlace
        </Button>
        {volver}
      </Stack>
    </PantallaPublica>
  );
}
