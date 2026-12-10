import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from '../modulos/auth/AuthContext';
import Cargando from '../comun/componentes/Cargando';
import AppLayout from './AppLayout';
import RutaPermitida from './RutaPermitida';
import LoginScreen from '../modulos/auth/LoginScreen';
import RecuperarScreen from '../modulos/auth/RecuperarScreen';
import RestablecerScreen from '../modulos/auth/RestablecerScreen';
import SinConexionScreen from '../modulos/auth/SinConexionScreen';
import InicioScreen from '../modulos/inicio/InicioScreen';
import CapturaListaScreen from '../modulos/proespinna/captura/CapturaListaScreen';
import CapturaFormScreen from '../modulos/proespinna/captura/CapturaFormScreen';
import ConsultaScreen from '../modulos/proespinna/consulta/ConsultaScreen';
import ConsultaDetalleScreen from '../modulos/proespinna/consulta/ConsultaDetalleScreen';
import SeguimientoBandejaScreen from '../modulos/proespinna/seguimiento/SeguimientoBandejaScreen';
import SeguimientoDetalleScreen from '../modulos/proespinna/seguimiento/SeguimientoDetalleScreen';
import CapturaEspecialListaScreen from '../modulos/especial/captura/CapturaEspecialListaScreen';
import CapturaEspecialFormScreen from '../modulos/especial/captura/CapturaEspecialFormScreen';
import SeguimientoEspecialBandejaScreen from '../modulos/especial/seguimiento/SeguimientoEspecialBandejaScreen';
import SeguimientoEspecialDetalleScreen from '../modulos/especial/seguimiento/SeguimientoEspecialDetalleScreen';
import ConsultaEspecialScreen from '../modulos/especial/consulta/ConsultaEspecialScreen';
import ConsultaEspecialDetalleScreen from '../modulos/especial/consulta/ConsultaEspecialDetalleScreen';
import ReportesScreen from '../modulos/reporte/ReportesScreen';
import PeriodosScreen from '../modulos/periodo/PeriodosScreen';
import UsuariosScreen from '../modulos/usuario/UsuariosScreen';

/** Envuelve una pantalla para que solo la vea quien tiene ese módulo en su menú. */
const permitida = (ruta, pantalla) => <RutaPermitida ruta={ruta}>{pantalla}</RutaPermitida>;

/**
 * Todas las URL de la app. Cada estado de la sesión tiene su propio juego de rutas:
 * sin sesión solo existen las públicas, y cualquier otra URL manda al login.
 */
export default function App() {
  const { estado } = useAuth();

  if (estado.tipo === 'cargando') return <Cargando alto="100vh" />;

  return (
    <Routes>
      {/* El enlace del correo funciona aunque haya una sesión abierta. */}
      <Route path="/restablecer-password" element={<RestablecerScreen />} />

      {estado.tipo === 'sinConexion' ? (
        <Route path="*" element={<SinConexionScreen />} />
      ) : estado.tipo === 'sinSesion' ? (
        <>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/recuperar" element={<RecuperarScreen />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </>
      ) : (
        <Route element={<AppLayout />}>
          <Route index element={<InicioScreen />} />
          <Route path="captura" element={permitida('/captura', <CapturaListaScreen />)} />
          <Route path="captura/nuevo" element={permitida('/captura', <CapturaFormScreen />)} />
          <Route path="captura/:id" element={permitida('/captura', <CapturaFormScreen />)} />
          <Route path="captura/especial" element={permitida('/captura', <CapturaEspecialListaScreen />)} />
          <Route path="captura/especial/nuevo" element={permitida('/captura', <CapturaEspecialFormScreen />)} />
          <Route path="captura/especial/:id" element={permitida('/captura', <CapturaEspecialFormScreen />)} />
          <Route path="consulta" element={permitida('/consulta', <ConsultaScreen />)} />
          <Route path="consulta/:id" element={permitida('/consulta', <ConsultaDetalleScreen />)} />
          <Route path="consulta/especial" element={permitida('/consulta', <ConsultaEspecialScreen />)} />
          <Route path="consulta/especial/:id" element={permitida('/consulta', <ConsultaEspecialDetalleScreen />)} />
          <Route path="seguimiento" element={permitida('/seguimiento', <SeguimientoBandejaScreen />)} />
          <Route path="seguimiento/:id" element={permitida('/seguimiento', <SeguimientoDetalleScreen />)} />
          <Route
            path="seguimiento/especial"
            element={permitida('/seguimiento', <SeguimientoEspecialBandejaScreen />)}
          />
          <Route
            path="seguimiento/especial/:id"
            element={permitida('/seguimiento', <SeguimientoEspecialDetalleScreen />)}
          />
          <Route path="reportes" element={permitida('/reportes', <ReportesScreen />)} />
          <Route path="periodos" element={permitida('/periodos', <PeriodosScreen />)} />
          <Route path="usuarios" element={permitida('/usuarios', <UsuariosScreen />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      )}
    </Routes>
  );
}
