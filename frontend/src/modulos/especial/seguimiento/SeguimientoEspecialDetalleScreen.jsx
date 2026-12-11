import PantallaRevision from '../../../comun/componentes/PantallaRevision';
import { seguimientoEspecialApi } from '../api';
import DetalleEspecial from '../DetalleEspecial';

/** /seguimiento/especial/:id — revisión de un registro del Programa Especial NNA. */
export default function SeguimientoEspecialDetalleScreen() {
  return <PantallaRevision api={seguimientoEspecialApi} Detalle={DetalleEspecial} />;
}
