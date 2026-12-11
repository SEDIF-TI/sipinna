import { Suspense, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuRounded from '@mui/icons-material/MenuRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { CampanaAvisos, useAvisar } from '../comun/avisos/Avisos';
import CambiarPasswordDialogo from '../modulos/auth/CambiarPasswordDialogo';
import { useSesion } from '../modulos/auth/AuthContext';
import { esCapturista, nombreDelRol } from '../modulos/auth/roles';
import { useVigilarPeriodos } from './useVigilarPeriodos';
import { useVigilarRegistros } from './useVigilarRegistros';
import { menuDelUsuario } from './rutas';
import { ALTO_PIE } from '../comun/layout';
import Cargando from '../comun/componentes/Cargando';
import AvisoSesion from './AvisoSesion';
import logoFamilias from '../assets/logo-familias-dif.png';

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

// Botón del menú del encabezado. NavLink le pone la clase "active" a la opción de la página actual.
const estiloOpcion = {
  height: 40,
  px: 1.5,
  borderRadius: '12px',
  color: 'secondary.main',
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  minWidth: 0,
  '& .MuiButton-startIcon': { display: { md: 'none', lg: 'inherit' }, mr: 1 },
  '&:hover': { bgcolor: 'rgba(115,10,33,.06)' },
  '&.active, &[aria-current="true"]': { bgcolor: 'rgba(115,10,33,.09)', color: 'primary.main', fontWeight: 700 },
  // Responde al presionar (no al soltar), salvo que el sistema pida menos movimiento.
  transition: 'transform 100ms ease-out, background-color 160ms ease',
  '&:active': { transform: 'scale(.96)' },
  '@media (prefers-reduced-motion: reduce)': { '&:active': { transform: 'none' } },
};

// Menús desplegables con el mismo material translúcido que el encabezado.
const papelMenu = {
  mt: 1,
  borderRadius: '16px',
  bgcolor: 'rgba(255,255,255,.92)',
  backdropFilter: 'blur(20px) saturate(180%)',
  boxShadow: '0 16px 40px rgba(64,64,63,.18), 0 0 0 1px rgba(0,0,0,.06)',
  '& .MuiList-root': { p: 1 },
  '& .MuiMenuItem-root': { borderRadius: '10px' },
};

/** Marco de todas las pantallas con sesión: encabezado con el menú y, debajo, el contenido. */
export default function AppLayout() {
  const { usuario, modulos, token, cerrarSesion } = useSesion();
  // Al capturista se le avisa cuando se abre o se cierra un periodo y cuando le aprueban o regresan un registro.
  const vigilar = {
    activo: esCapturista(usuario.rol) && modulos.includes('captura') && !!usuario.secretaria,
    token,
    cuenta: String(usuario.id ?? usuario.username),
  };
  useVigilarPeriodos(vigilar);
  useVigilarRegistros(vigilar);
  const [menuMovil, setMenuMovil] = useState(false);
  const [anclaCuenta, setAnclaCuenta] = useState(null);
  const [saliendo, setSaliendo] = useState(false);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);
  const avisar = useAvisar();

  // Las opciones salen de los permisos de cada usuario: cada rol ve solo lo suyo.
  const opciones = menuDelUsuario(modulos, usuario.rol).filter((o) => !o.oculto);
  const principales = opciones.filter((o) => o.grupo !== 'admin');
  const administracion = opciones.filter((o) => o.grupo === 'admin');

  const salir = async () => {
    setSaliendo(true);
    await cerrarSesion();
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Encabezado translúcido: el contenido pasa por debajo al hacer scroll. */}
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          bgcolor: 'rgba(255,255,255,.8)',
          backdropFilter: 'blur(20px) saturate(180%)',
          borderBottom: '1px solid rgba(0,0,0,.06)',
          '@media (prefers-reduced-transparency: reduce)': { bgcolor: '#fff', backdropFilter: 'none' },
        }}
      >
        {/* Franja guinda institucional */}
        <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
        <Toolbar sx={{ gap: { xs: 1, md: 2.5 }, maxWidth: 1240, width: '100%', mx: 'auto', px: { xs: 2, sm: 3 } }}>
          <IconButton
            edge="start"
            aria-label="Abrir menú"
            onClick={() => setMenuMovil(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuRounded />
          </IconButton>

          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.01em', color: 'primary.main' }}>
              SIPINNA
            </Typography>
          </Stack>

          {/* Menú principal: en el encabezado desde tablet; en celular se abre con ☰. */}
          <Box
            component="nav"
            aria-label="Menú principal"
            sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5, flexGrow: 1 }}
          >
            {principales.map(({ ruta, titulo, Icono }) => (
              <Button
                key={ruta}
                component={NavLink}
                to={ruta}
                end={ruta === '/'}
                startIcon={<Icono />}
                sx={estiloOpcion}
              >
                {titulo}
              </Button>
            ))}

            {/* Opciones de administración (superadministrador): separadas por una línea, a la vista. */}
            {administracion.length > 0 ? <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1.5 }} /> : null}
            {administracion.map(({ ruta, titulo, Icono }) => (
              <Button key={ruta} component={NavLink} to={ruta} startIcon={<Icono />} sx={estiloOpcion}>
                {titulo}
              </Button>
            ))}
          </Box>

          <Box sx={{ flexGrow: 1, display: { md: 'none' } }} />
          <Box
            component="img"
            src={logoFamilias}
            alt="Familias, Sistema Estatal DIF"
            sx={{ height: 28, display: { xs: 'none', lg: 'block' }, flexShrink: 0 }}
          />
          <CampanaAvisos />
          {/* Pastilla de la cuenta: avatar + flecha, para que se note que abre un menú. */}
          <Button
            onClick={(e) => setAnclaCuenta(e.currentTarget)}
            aria-label={`${inicialesDe(usuario.username)}, cuenta de ${usuario.username}`}
            aria-haspopup="menu"
            aria-expanded={anclaCuenta ? 'true' : undefined}
            endIcon={<ExpandMoreRounded sx={{ color: 'secondary.main' }} />}
            sx={{
              flexShrink: 0,
              minWidth: 0,
              p: '4px 10px 4px 4px',
              borderRadius: 999,
              bgcolor: '#fff',
              boxShadow: '0 0 0 1px rgba(0,0,0,.08)',
              '& .MuiButton-endIcon': { ml: 0.5 },
              '&:hover': { bgcolor: '#fff', boxShadow: '0 0 0 1px rgba(0,0,0,.16)' },
              transition: 'transform 100ms ease-out, box-shadow 160ms ease',
              '&:active': { transform: 'scale(.97)' },
              '@media (prefers-reduced-motion: reduce)': { '&:active': { transform: 'none' } },
            }}
          >
            <Avatar sx={{ bgcolor: 'primary.main', width: 34, height: 34, fontSize: 14, fontWeight: 700 }}>
              {inicialesDe(usuario.username) || null}
            </Avatar>
          </Button>
        </Toolbar>
      </AppBar>

      {/* Menú de la cuenta: sale del avatar (esquina superior derecha). */}
      <Menu
        anchorEl={anclaCuenta}
        open={!!anclaCuenta}
        onClose={() => setAnclaCuenta(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { ...papelMenu, width: 280 } } }}
      >
        <Stack sx={{ px: 1.5, py: 1 }}>
          <Typography sx={{ fontWeight: 700 }} noWrap>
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
        <Divider sx={{ my: 0.5 }} />
        <MenuItem
          onClick={() => {
            setAnclaCuenta(null);
            setCambiandoPassword(true);
          }}
          sx={{ py: 1.25 }}
        >
          <ListItemIcon>
            <KeyOutlined />
          </ListItemIcon>
          Cambiar contraseña
        </MenuItem>
        <MenuItem onClick={salir} disabled={saliendo} sx={{ color: 'error.main', py: 1.25, fontWeight: 600 }}>
          <ListItemIcon>
            <LogoutRounded color="error" />
          </ListItemIcon>
          {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </MenuItem>
      </Menu>

      {/* Celular: el mismo menú en un panel lateral, con Administración como sección aparte. */}
      <Drawer open={menuMovil} onClose={() => setMenuMovil(false)} sx={{ display: { md: 'none' } }}>
        <Box component="nav" aria-label="Menú principal" sx={{ width: 264, p: 1.5 }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', px: 1, py: 1.5 }}>
            <Typography sx={{ fontWeight: 800, color: 'primary.main' }}>SIPINNA</Typography>
          </Stack>
          {[
            { titulo: null, items: principales },
            { titulo: 'Administración', items: administracion },
          ]
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <List
                key={g.titulo ?? 'principal'}
                disablePadding
                subheader={
                  g.titulo ? (
                    <ListSubheader sx={{ bgcolor: 'transparent', lineHeight: '36px' }}>{g.titulo}</ListSubheader>
                  ) : null
                }
              >
                {g.items.map(({ ruta, titulo, Icono }) => (
                  <ListItemButton
                    key={ruta}
                    component={NavLink}
                    to={ruta}
                    end={ruta === '/'}
                    onClick={() => setMenuMovil(false)}
                    sx={{
                      borderRadius: '12px',
                      mb: 0.5,
                      '&.active': {
                        bgcolor: 'rgba(115,10,33,.09)',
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
            ))}
        </Box>
      </Drawer>

      <AvisoSesion />
      <CambiarPasswordDialogo
        abierto={cambiandoPassword}
        onCerrar={() => setCambiandoPassword(false)}
        onCambiada={() => avisar('Tu contraseña se cambió. Las demás sesiones se cerraron.')}
      />
      <Box component="main" sx={{ pb: `${ALTO_PIE + 16}px` }}>
        <Stack spacing={3} sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1240, mx: 'auto' }}>
          <Suspense fallback={<Cargando />}>
            <Outlet />
          </Suspense>
        </Stack>
      </Box>

      {/* Pie fijo: siempre visible abajo. El main deja su alto libre para que no tape la última fila. */}
      <Box
        component="footer"
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: (t) => t.zIndex.appBar - 1,
          height: ALTO_PIE,
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          bgcolor: 'rgba(255,255,255,.8)',
          backdropFilter: 'blur(20px) saturate(180%)',
          borderTop: '1px solid rgba(0,0,0,.06)',
          '@media (prefers-reduced-transparency: reduce)': { bgcolor: '#fff', backdropFilter: 'none' },
        }}
      >
        <Typography variant="caption" color="text.secondary">
          © {new Date().getFullYear()} Desarrollado por el Departamento de Soporte Técnico
        </Typography>
      </Box>
    </Box>
  );
}
