import { AvisosProvider } from '../comun/avisos/Avisos';
import { useAuth } from '../modulos/auth/AuthContext';

/** Los avisos van por cuenta: al cambiar quién inició sesión, key cambia y el proveedor arranca de nuevo. */
export default function AvisosDeLaCuenta({ children }) {
  const { estado } = useAuth();
  const dueno = estado.tipo === 'conSesion' ? String(estado.usuario.id ?? estado.usuario.username) : null;
  return (
    <AvisosProvider key={dueno ?? 'sin-sesion'} dueno={dueno}>
      {children}
    </AvisosProvider>
  );
}
