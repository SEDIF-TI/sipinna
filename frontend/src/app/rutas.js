import HomeOutlined from '@mui/icons-material/HomeOutlined';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import { ROLES } from '../modulos/auth/roles';

/**
 * Opciones del menú. `modulo` es lo que manda el backend en GET /api/panel/menu
 * según los permisos del usuario. 'periodos' no viene ahí: el backend lo protege
 * por rol (SUPERADMINISTRADOR), así que se agrega aquí según el rol.
 * `grupo: 'admin'` = va dentro del desplegable "Administración" del encabezado.
 * `oculto: true` = no sale en el encabezado (su lista vive en el Inicio), pero sigue dando permiso a sus pantallas.
 */
export const MENU = [
  { ruta: '/', titulo: 'Inicio', Icono: HomeOutlined },
  { ruta: '/captura', titulo: 'Captura', Icono: EditNoteOutlined, modulo: 'captura', oculto: true },
  { ruta: '/consulta', titulo: 'Consulta', Icono: SearchOutlined, modulo: 'consulta' },
  { ruta: '/seguimiento', titulo: 'Seguimiento', Icono: FactCheckOutlined, modulo: 'seguimiento', oculto: true },
  { ruta: '/reportes', titulo: 'Reportes', Icono: BarChartOutlined, modulo: 'reportes' },
  {
    ruta: '/periodos',
    titulo: 'Periodos',
    Icono: CalendarMonthOutlined,
    rol: ROLES.SUPERADMINISTRADOR,
    grupo: 'admin',
    descripcion: 'Abre y cierra los trimestres de captura',
  },
  {
    ruta: '/usuarios',
    titulo: 'Usuarios',
    Icono: GroupOutlined,
    modulo: 'usuarios',
    grupo: 'admin',
    descripcion: 'Cuentas, secretarías y auditoría',
  },
];

/** Opciones del menú que puede ver este usuario. */
export function menuDelUsuario(modulos, rol) {
  return MENU.filter((m) => (m.modulo ? modulos.includes(m.modulo) : m.rol ? m.rol === rol : true));
}
