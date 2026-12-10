import { useSesion } from '../auth/AuthContext';
import { esCapturista } from '../auth/roles';
import InicioAdminScreen from './InicioAdminScreen';
import InicioCapturistaScreen from './InicioCapturistaScreen';

/** El capturista ve sus capturas; los demás roles, lo que enviaron las secretarías. */
export default function InicioScreen() {
  const { usuario } = useSesion();
  return esCapturista(usuario.rol) ? <InicioCapturistaScreen /> : <InicioAdminScreen />;
}
