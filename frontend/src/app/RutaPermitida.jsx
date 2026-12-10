import { Navigate } from 'react-router';
import { useSesion } from '../modulos/auth/AuthContext';
import { menuDelUsuario } from './rutas';

/**
 * Solo muestra la pantalla si el módulo está en el menú del usuario; si no, lo manda al inicio.
 * (El backend también lo valida: esto solo evita mostrar una pantalla que respondería 403.)
 */
export default function RutaPermitida({ ruta, children }) {
  const { modulos, usuario } = useSesion();
  const permitida = menuDelUsuario(modulos, usuario.rol).some((m) => m.ruta === ruta);
  return permitida ? children : <Navigate to="/" replace />;
}
