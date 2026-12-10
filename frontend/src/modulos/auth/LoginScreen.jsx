import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Button, IconButton, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import KeyboardCapslockRounded from '@mui/icons-material/KeyboardCapslockRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import { ApiError } from '../../comun/api/client';
import { useAuth } from './AuthContext';
import PantallaPublica from './PantallaPublica';

// Campo con la etiqueta arriba (no flotante), borde redondeado y anillo guinda al enfocar.
const estiloCampo = {
  '& .MuiOutlinedInput-root': {
    minHeight: 52,
    borderRadius: '14px',
    transition: 'box-shadow 160ms cubic-bezier(.2,.8,.2,1)',
    '&.Mui-focused': { boxShadow: '0 0 0 4px rgba(115,10,33,.12)' },
    '&.Mui-error.Mui-focused': { boxShadow: '0 0 0 4px rgba(179,38,30,.10)' },
  },
  '& .MuiOutlinedInput-notchedOutline': { borderWidth: '1.5px' },
  '& .MuiFormHelperText-root': { mx: 0, fontWeight: 500 },
  // Etiqueta dentro del campo: se corre a la derecha del ícono mientras está abajo.
  '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { transform: 'translate(46px, 15px) scale(1)' },
  '& .MuiInputLabel-shrink': { fontWeight: 600 },
  '@media (prefers-reduced-motion: reduce)': { '& .MuiInputLabel-root': { transition: 'none' } },
};

const iconoCampo = { color: 'text.secondary', fontSize: 20 };

export default function LoginScreen() {
  const { estado, iniciarSesion } = useAuth();
  // Por qué se cerró la sesión anterior (ej. "Tu sesión expiró").
  const aviso = estado.tipo === 'sinSesion' ? estado.aviso : null;
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [mayus, setMayus] = useState(false);
  const [foco, setFoco] = useState(null); // 'usuario' | 'contrasena' | null
  // Chrome puede autocompletar sin avisarle a React; MUI lo detecta con una animación ('mui-auto-fill').
  const [autollenado, setAutollenado] = useState({ usuario: false, contrasena: false });
  const usuarioArriba = foco === 'usuario' || usuario !== '' || autollenado.usuario;
  const contrasenaArriba = foco === 'contrasena' || contrasena !== '' || autollenado.contrasena;
  const detectarAutollenado = (campo) => (e) => {
    if (e.animationName === 'mui-auto-fill') setAutollenado((x) => ({ ...x, [campo]: true }));
    if (e.animationName === 'mui-auto-fill-cancel') setAutollenado((x) => ({ ...x, [campo]: false }));
  };
  const [cargando, setCargando] = useState(false);
  // Un error por campo (debajo de cada uno) y otro general para lo que responde el servidor.
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);

  // Avisar de Bloq Mayús ANTES de que la contraseña falle.
  const revisarMayus = (e) => setMayus(e.getModifierState?.('CapsLock') ?? false);

  // Un <form> con onSubmit: así funciona la tecla Enter y el navegador ofrece guardar la contraseña.
  const enviar = async (e) => {
    e.preventDefault();
    if (cargando) return;
    const nuevos = {
      usuario: usuario.trim() ? null : 'Escribe tu correo o usuario.',
      contrasena: contrasena ? null : 'Escribe tu contraseña.',
    };
    setErrores(nuevos);
    if (nuevos.usuario || nuevos.contrasena) return;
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
          <Typography variant="h1" sx={{ fontSize: 30, lineHeight: 1.12, letterSpacing: '-0.022em' }}>
            Iniciar sesión
          </Typography>
          <Typography sx={{ mt: 1, fontSize: 15, lineHeight: 1.55, color: 'text.secondary' }}>
            Ingresa con la cuenta que te asignó la Secretaría Ejecutiva.
          </Typography>
        </div>

        <div>
          <TextField
            id="usuario"
            value={usuario}
            onChange={(e) => {
              setUsuario(e.target.value);
              setErrores((x) => ({ ...x, usuario: null })); // el error se va en cuanto el usuario corrige
            }}
            label="Correo o usuario"
            onFocus={() => setFoco('usuario')}
            onBlur={() => setFoco(null)}
            autoComplete="username"
            required
            error={!!errores.usuario}
            helperText={errores.usuario}
            sx={estiloCampo}
            slotProps={{
              // MUI deja la etiqueta siempre arriba si hay ícono al inicio: aquí decidimos cuándo sube.
              inputLabel: { shrink: usuarioArriba },
              htmlInput: { onAnimationStart: detectarAutollenado('usuario') },
              input: {
                notched: usuarioArriba, // el hueco en el borde donde se acomoda la etiqueta
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineRounded sx={iconoCampo} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </div>

        <div>
          <TextField
            id="contrasena"
            type={mostrar ? 'text' : 'password'}
            value={contrasena}
            onChange={(e) => {
              setContrasena(e.target.value);
              setErrores((x) => ({ ...x, contrasena: null }));
            }}
            onKeyUp={revisarMayus}
            onKeyDown={revisarMayus}
            onFocus={() => setFoco('contrasena')}
            onBlur={() => {
              setFoco(null);
              setMayus(false);
            }}
            label="Contraseña"
            autoComplete="current-password"
            required
            error={!!errores.contrasena}
            helperText={errores.contrasena}
            sx={estiloCampo}
            slotProps={{
              inputLabel: { shrink: contrasenaArriba },
              htmlInput: { onAnimationStart: detectarAutollenado('contrasena') },
              input: {
                notched: contrasenaArriba,
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={iconoCampo} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setMostrar((v) => !v)}
                      aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      edge="end"
                      sx={{ borderRadius: '10px', '&:active': { transform: 'scale(.9)' } }}
                    >
                      {mostrar ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          {mayus ? (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ mt: 1, alignItems: 'center', color: 'warning.main', fontSize: 13, fontWeight: 500 }}
            >
              <KeyboardCapslockRounded sx={{ fontSize: 16 }} />
              <span>Bloq Mayús está activado</span>
            </Stack>
          ) : null}
        </div>

        {/* El resultado del intento va junto al botón que lo provocó. */}
        {error ? <Alert severity="error">{error}</Alert> : aviso ? <Alert severity="info">{aviso}</Alert> : null}

        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={cargando}
          sx={{
            minHeight: 52,
            borderRadius: '14px',
            fontSize: 16,
            fontWeight: 700,
            boxShadow: '0 6px 16px rgba(115,10,33,.25)',
            // Responde al presionar, no al soltar.
            transition: 'transform 100ms ease-out, background-color 160ms ease',
            '&:active': { transform: 'scale(.97)' },
            '@media (prefers-reduced-motion: reduce)': { '&:active': { transform: 'none' } },
          }}
        >
          Iniciar sesión
        </Button>
        <Link
          component={RouterLink}
          to="/recuperar"
          underline="hover"
          sx={{ alignSelf: 'center', fontSize: 14, fontWeight: 600 }}
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </Stack>
    </PantallaPublica>
  );
}
