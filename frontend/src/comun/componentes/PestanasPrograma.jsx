import { Link as RouterLink } from 'react-router';
import { Box, Tab, Tabs } from '@mui/material';

/**
 * Pestañas para cambiar entre los dos programas dentro de un módulo.
 * Son enlaces: /captura ↔ /captura/especial, /seguimiento ↔ /seguimiento/especial.
 */
export default function PestanasPrograma({ base, actual }) {
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Tabs value={actual}>
        <Tab value="proespinna" label="PROESPINNA" component={RouterLink} to={base} />
        <Tab value="especial" label="Programa Especial NNA" component={RouterLink} to={`${base}/especial`} />
      </Tabs>
    </Box>
  );
}
