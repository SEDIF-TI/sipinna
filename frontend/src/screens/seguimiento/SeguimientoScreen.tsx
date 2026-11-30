import { useState } from 'react';
import SeguimientoBandejaScreen from './SeguimientoBandejaScreen';
import SeguimientoDetalleScreen from './SeguimientoDetalleScreen';

export type SeguimientoInicial = { tipo: 'bandeja' } | { tipo: 'abrir'; id: number };

type Vista = { tipo: 'bandeja'; mensaje?: string } | { tipo: 'detalle'; id: number };

// Módulo "seguimiento" (permiso DAR_SEGUIMIENTO): bandeja de revisión y detalle.
export default function SeguimientoScreen({ inicial }: { inicial: SeguimientoInicial }) {
  const [vista, setVista] = useState<Vista>(
    inicial.tipo === 'abrir' ? { tipo: 'detalle', id: inicial.id } : { tipo: 'bandeja' },
  );

  if (vista.tipo === 'detalle') {
    return (
      <SeguimientoDetalleScreen
        key={vista.id}
        id={vista.id}
        onVolver={(mensaje) => setVista({ tipo: 'bandeja', mensaje })}
      />
    );
  }
  return (
    <SeguimientoBandejaScreen
      key={vista.mensaje ?? 'bandeja'}
      mensaje={vista.mensaje}
      onAbrir={(id) => setVista({ tipo: 'detalle', id })}
    />
  );
}
