import { useSearchParams } from 'react-router';
import { Box, Tab, Tabs } from '@mui/material';
import Encabezado from '../../comun/componentes/Encabezado';
import AuditoriaTab from './AuditoriaTab';
import SecretariasTab from './SecretariasTab';
import UsuariosTab from './UsuariosTab';

const PESTANAS = {
  usuarios: { titulo: 'Usuarios', subtitulo: 'Da de alta a las personas que usan SIPINNA y asígnales su secretaría.' },
  secretarias: { titulo: 'Secretarías', subtitulo: 'Cada secretaría tiene un solo capturista asignado.' },
  auditoria: { titulo: 'Bitácora', subtitulo: 'Quién hizo qué y cuándo dentro de SIPINNA.' },
};

// Módulo "usuarios" (permiso GESTIONAR_USUARIOS, solo superadmin).
// La pestaña va en la URL (?pestana=auditoria) para poder recargar o compartir el enlace. En pantalla se llama
// «Catálogo» y la pestaña «Bitácora»; las claves de la URL se quedan igual para no romper enlaces guardados.
export default function UsuariosScreen() {
  const [params, setParams] = useSearchParams();
  const pestana = PESTANAS[params.get('pestana')] ? params.get('pestana') : 'usuarios';

  return (
    <>
      <Encabezado titulo="Catálogo" subtitulo={PESTANAS[pestana].subtitulo} />
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={pestana} onChange={(_, p) => setParams({ pestana: p }, { replace: true })}>
          {Object.entries(PESTANAS).map(([clave, p]) => (
            <Tab key={clave} value={clave} label={p.titulo} />
          ))}
        </Tabs>
      </Box>
      {pestana === 'usuarios' ? <UsuariosTab /> : pestana === 'secretarias' ? <SecretariasTab /> : <AuditoriaTab />}
    </>
  );
}
