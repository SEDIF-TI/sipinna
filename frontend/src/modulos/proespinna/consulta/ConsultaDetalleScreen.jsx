import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Alert } from '@mui/material';
import { formatearFecha } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import Encabezado from '../../../comun/componentes/Encabezado';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import { useSesion } from '../../auth/AuthContext';
import { proespinnaApi, seguimientoApi } from '../api';
import Bloque from '../../../comun/componentes/Bloque';
import Historial from '../../../comun/componentes/Historial';
import DetalleRegistro from '../DetalleRegistro';

/** Un registro en solo lectura, con su historial. */
export default function ConsultaDetalleScreen() {
  const id = Number(useParams().id);
  const { token, modulos } = useSesion();
  const veTodo = modulos.includes('seguimiento');
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelado = false;
    // El revisor usa el endpoint de seguimiento; el capturista, el de sus propios registros.
    const pedir = veTodo
      ? seguimientoApi.detalle(token, id)
      : Promise.all([proespinnaApi.obtener(token, id), proespinnaApi.historial(token, id)]).then(
          ([registro, historial]) => ({ registro, historial }),
        );
    pedir.then((d) => !cancelado && setDetalle(d)).catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [id, veTodo, token]);

  const volver = { texto: 'Volver a la consulta', a: '/consulta' };
  if (error) {
    return (
      <>
        <Encabezado volver={volver} titulo="Registro" />
        <Alert severity="error">{error}</Alert>
      </>
    );
  }
  if (!detalle) return <Cargando />;
  const r = detalle.registro;
  return (
    <>
      <Encabezado
        volver={volver}
        titulo={r.nombreActividad}
        subtitulo={`${r.secretaria.nombre} · capturó ${r.creadoPor}${r.fechaEnvio ? ` · enviado ${formatearFecha(r.fechaEnvio)}` : ''}`}
        accion={<ChipEstatus estatus={r.estatus} />}
      />
      <DetalleRegistro registro={r} />
      <Bloque titulo="Historial">
        <Historial items={detalle.historial} />
      </Bloque>
    </>
  );
}
