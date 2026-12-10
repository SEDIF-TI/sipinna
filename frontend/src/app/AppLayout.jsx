import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import MenuRounded from '@mui/icons-material/MenuRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import { Snackbar } from '@mui/material';
import CambiarPasswordDialogo from '../modulos/auth/CambiarPasswordDialogo';
import { useSesion } from '../modulos/auth/AuthContext';
import { nombreDelRol } from '../modulos/auth/roles';
import { menuDelUsuario } from './rutas';
import isotipo from '../assets/isotipo-sipinna.png';
import logoFamilias from '../assets/logo-familias-dif.png';

const ANCHO_MENU = 248;

/** "juan.perez" → "JP", "maria_lopez@dif.gob.mx" → "ML". */
function inicialesDe(username) {
  return username
    .split('@')[0]
    .split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toLocaleUpperCase('es-MX');
}

/** Marco de todas las pantallas con sesión: barra superior, menú lateral y contenido. */
export default function AppLayout() {
  const { usuario, modulos, cerrarSesion } = useSesion();
  const tema = useTheme();
  const escritorio = useMediaQuery(tema.breakpoints.up('md'));
  const [menuMovil, setMenuMovil] = useState(false);
  const [anclaCuenta, setAnclaCuenta] = useState(null);
  const [saliendo, setSaliendo] = useState(false);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);
  const [aviso, setAviso] = useState(null);

  const opciones = menuDelUsuario(modulos, usuario.rol);

  const salir = async () => {
    setSaliendo(true);
    await cerrarSesion();
  };

  const menu = (
    <Box component="nav" aria-label="Menú principal" sx={{ p: 1.5 }}>
      <List disablePadding>
        {opciones.map(({ ruta, titulo, Icono }) => (
          <ListItemButton
            key={ruta}
            component={NavLink}
            to={ruta}
            end={ruta === '/'}
            onClick={() => setMenuMovil(false)}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              // NavLink le pone la clase "active" a la opción de la página actual.
              '&.active': {
                bgcolor: 'rgba(115, 10, 33, 0.08)',
                color: 'primary.main',
                '& svg': { color: 'primary.main' },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38 }}>
              <Icono />
            </ListItemIcon>
            <ListItemText primary={titulo} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: 14 } } }} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{ zIndex: (t) => t.zIndex.drawer + 1, borderBottom: 1, borderColor: 'divider' }}
      >
        {/* Franja guinda institucional */}
        <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
        <Toolbar sx={{ gap: 1.5 }}>
          {escritorio ? null : (
            <IconButton edge="start" aria-label="Abrir menú" onClick={() => setMenuMovil(true)}>
              <MenuRounded />
            </IconButton>
          )}
          <Box component="img" src={isotipo} alt="" sx={{ height: 40, width: 40 }} />
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 18, lineHeight: 1.1, color: 'secondary.main' }}>
              SIPINNA
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.2 }}
            >
              Sistema de Protección Integral de Niñas, Niños y Adolescentes
            </Typography>
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Box
            component="img"
            src={logoFamilias}
            alt="Familias, Sistema Estatal DIF"
            sx={{ height: 34, display: { xs: 'none', md: 'block' }, mr: 1 }}
          />
          <IconButton
            onClick={(e) => setAnclaCuenta(e.currentTarget)}
            aria-label={`Cuenta de ${usuario.username}`}
            aria-haspopup="menu"
          >
            <Avatar sx={{ bgcolor: 'primary.main', width: 38, height: 38, fontSize: 15, fontWeight: 700 }}>
              {inicialesDe(usuario.username) || null}
            </Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={anclaCuenta}
        open={!!anclaCuenta}
        onClose={() => setAnclaCuenta(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 280, mt: 1 } } }}
      >
        <Stack sx={{ px: 2, py: 1.5 }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>
            {usuario.username}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {nombreDelRol(usuario.rol)}
          </Typography>
          {usuario.secretaria ? (
            <Typography variant="body2" color="text.secondary">
              {usuario.secretaria}
            </Typography>
          ) : null}
        </Stack>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnclaCuenta(null);
            setCambiandoPassword(true);
          }}
          sx={{ py: 1.5 }}
        >
          <ListItemIcon>
            <KeyOutlined />
          </ListItemIcon>
          Cambiar contraseña
        </MenuItem>
        <MenuItem onClick={salir} disabled={saliendo} sx={{ color: 'error.main', py: 1.5 }}>
          <ListItemIcon>
            <LogoutRounded color="error" />
          </ListItemIcon>
          {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </MenuItem>
      </Menu>

      <CambiarPasswordDialogo
        abierto={cambiandoPassword}
        onCerrar={() => setCambiandoPassword(false)}
        onCambiada={() => setAviso('Tu contraseña se cambió. Las demás sesiones se cerraron.')}
      />
      <Snackbar
        open={!!aviso}
        autoHideDuration={5000}
        onClose={() => setAviso(null)}
        message={aviso}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />

      {/* En escritorio el menú está fijo; en celular se abre con el botón ☰ */}
      <Drawer
        variant={escritorio ? 'permanent' : 'temporary'}
        open={escritorio || menuMovil}
        onClose={() => setMenuMovil(false)}
        sx={{ width: ANCHO_MENU, flexShrink: 0, '& .MuiDrawer-paper': { width: ANCHO_MENU, boxSizing: 'border-box' } }}
      >
        <Toolbar sx={{ mt: '4px' }} />
        {menu}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Toolbar sx={{ mt: '4px' }} />
        <Stack spacing={3} sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1240, mx: 'auto' }}>
          <Outlet />
        </Stack>
      </Box>
    </Box>
  );
}
