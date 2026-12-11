import { lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from '../modulos/auth/AuthContext';
import Cargando from '../comun/componentes/Cargando';
import AppLayout from './AppLayout';
import RutaPermitida from './RutaPermitida';
import LoginScreen from '../modulos/auth/LoginScreen';
import RecuperarScreen from '../modulos/auth/RecuperarScreen';
import RestablecerScreen from '../modulos/auth/RestablecerScreen';
import SinConexionScreen from '../modulos/auth/SinConexionScreen';

// Cada pantalla se descarga la primera vez que se abre (React.lazy): el capturista no baja Reportes ni
// las pantallas de administración. Mientras llega, AppLayout muestra <Cargando> (Suspense).
const InicioScreen = lazy(() => import('../modulos/inicio/InicioScreen'));
const CapturaFormScreen = lazy(() => import('../modulos/proespinna/captura/CapturaFormScreen'));
const ConsultaScreen = lazy(() => import('../modulos/proespinna/consulta/ConsultaScreen'));
const ConsultaDetalleScreen = lazy(() => import('../modulos/proespinna/consulta/ConsultaDetalleScreen'));
const SeguimientoDetalleScreen = lazy(() => import('../modulos/proespinna/seguimiento/SeguimientoDetalleScreen'));
const CapturaEspecialFormScreen = lazy(() => import('../modulos/especial/captura/CapturaEspecialFormScreen'));
const SeguimientoEspecialDetalleScreen = lazy(
  () => import('../modulos/especial/seguimiento/SeguimientoEspecialDetalleScreen'),
);
const ConsultaEspecialScreen = lazy(() => import('../modulos/especial/consulta/ConsultaEspecialScreen'));
const ConsultaEspecialDetalleScreen = lazy(() => import('../modulos/especial/consulta/ConsultaEspecialDetalleScreen'));
const ReportesScreen = lazy(() => import('../modulos/reporte/ReportesScreen'));
const PeriodosScreen = lazy(() => import('../modulos/periodo/PeriodosScreen'));
const UsuariosScreen = lazy(() => import('../modulos/usuario/UsuariosScreen'));

const VOLVER_A = 'sipinna.volverA';

/** Sin sesión: recuerda la pantalla en la que estaba (si la sesión venció a media captura) y va al login. */
function IrAlLogin() {
  const { pathname, search } = useLocation();
  if (pathname !== '/' && pathname !== '/login') {
    try {
      sessionStorage.setItem(VOLVER_A, pathname + search);
    } catch {
      // sin sessionStorage se vuelve al Inicio
    }
  }
  return <Navigate to="/login" replace />;
}

/** Con sesión en /login: regresa a la pantalla recordada o al Inicio. */
function VolverTrasLogin() {
  let destino = '/';
  try {
    destino = sessionStorage.getItem(VOLVER_A) ?? '/';
  } catch {
    // sin sessionStorage se va al Inicio
  }
  // Se borra en un efecto (no al dibujar): StrictMode dibuja dos veces y la segunda ya no lo encontraría.
  useEffect(() => {
    try {
      sessionStorage.removeItem(VOLVER_A);
    } catch {
      // nada que borrar
    }
  }, []);
  return <Navigate to={destino} replace />;
}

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
          <Route path="*" element={<IrAlLogin />} />
        </>
      ) : (
        <Route element={<AppLayout />}>
          {/* Recién iniciada la sesión: de vuelta a donde estaba (p. ej. el formulario que capturaba). */}
          <Route path="login" element={<VolverTrasLogin />} />
          <Route index element={<InicioScreen />} />
          {/* Las listas de Captura y Seguimiento ahora viven en el Inicio. */}
          <Route path="captura" element={<Navigate to="/" replace />} />
          <Route path="captura/nuevo" element={permitida('/captura', <CapturaFormScreen />)} />
          <Route path="captura/:id" element={permitida('/captura', <CapturaFormScreen />)} />
          <Route path="captura/especial" element={<Navigate to="/" replace />} />
          <Route path="captura/especial/nuevo" element={permitida('/captura', <CapturaEspecialFormScreen />)} />
          <Route path="captura/especial/:id" element={permitida('/captura', <CapturaEspecialFormScreen />)} />
          <Route path="consulta" element={permitida('/consulta', <ConsultaScreen />)} />
          <Route path="consulta/:id" element={permitida('/consulta', <ConsultaDetalleScreen />)} />
          <Route path="consulta/especial" element={permitida('/consulta', <ConsultaEspecialScreen />)} />
          <Route path="consulta/especial/:id" element={permitida('/consulta', <ConsultaEspecialDetalleScreen />)} />
          <Route path="seguimiento" element={<Navigate to="/" replace />} />
          <Route path="seguimiento/:id" element={permitida('/seguimiento', <SeguimientoDetalleScreen />)} />
          <Route path="seguimiento/especial" element={<Navigate to="/" replace />} />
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
