import PantallaRevision from '../../../comun/componentes/PantallaRevision';
import { seguimientoApi } from '../api';
import DetalleRegistro from '../DetalleRegistro';

/** /seguimiento/:id — revisión de un registro PROESPINNA. */
export default function SeguimientoDetalleScreen() {
  return <PantallaRevision api={seguimientoApi} Detalle={DetalleRegistro} />;
}
