import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Button, IconButton, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import { ApiError } from '../../comun/api/client';
import { useAuth } from './AuthContext';
import PantallaPublica from './PantallaPublica';

export default function LoginScreen() {
  const { estado, iniciarSesion } = useAuth();
  // Por qué se cerró la sesión anterior (ej. "Tu sesión expiró").
  const aviso = estado.tipo === 'sinSesion' ? estado.aviso : null;
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // Un <form> con onSubmit: así funciona la tecla Enter y el navegador ofrece guardar la contraseña.
  const enviar = async (e) => {
    e.preventDefault();
    if (cargando) return;
    if (!usuario.trim() || !contrasena) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }
    setError(null);
    setCargando(true);
    try {
      await iniciarSesion(usuario.trim(), contrasena);
      // Al iniciar sesión esta pantalla desaparece: no hay que tocar más estado.
    } catch (e) {
      setError(e instanceof ApiError && e.detalles ? Object.values(e.detalles).join(' ') : e.message);
      setCargando(false);
    }
  };

  return (
    <PantallaPublica>
      <Stack component="form" onSubmit={enviar} noValidate spacing={2.5}>
        <div>
          <Typography variant="h1">Iniciar sesión</Typography>
          <Typography variant="subtitle1" sx={{ mt: 0.5 }}>
            Ingresa con la cuenta que te asignó la Secretaría Ejecutiva.
          </Typography>
        </div>

        <TextField
          label="Correo o usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          autoComplete="username"
          autoFocus
          required
        />
        <TextField
          label="Contraseña"
          type={mostrar ? 'text' : 'password'}
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          autoComplete="current-password"
          required
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setMostrar((v) => !v)}
                    aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    edge="end"
                  >
                    {mostrar ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        {error ? <Alert severity="error">{error}</Alert> : aviso ? <Alert severity="info">{aviso}</Alert> : null}

        <Button type="submit" variant="contained" size="large" loading={cargando}>
          Iniciar sesión
        </Button>
        <Link component={RouterLink} to="/recuperar" sx={{ textAlign: 'center', fontWeight: 600 }}>
          ¿Olvidaste tu contraseña?
        </Link>
      </Stack>
    </PantallaPublica>
  );
}
