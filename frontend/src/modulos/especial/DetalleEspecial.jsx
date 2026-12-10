import { Stack, Typography } from '@mui/material';
import { isoADmy, nombreMes } from '../../comun/fechas';
import Bloque from '../../comun/componentes/Bloque';
import TablaEdades from './TablaEdades';

const numero = (n) => n.toLocaleString('es-MX');

/** Registro del Programa Especial en solo lectura (seguimiento). */
export default function DetalleEspecial({ registro: r }) {
  return (
    <Stack spacing={2}>
      <Bloque titulo="1. Periodo">
        <Dato etiqueta="Periodo">
          {r.periodo.etiqueta} · mes reportado: {nombreMes(r.mesReportado)}
        </Dato>
      </Bloque>
      <Bloque titulo="2. Estrategia y línea de acción">
        <Dato etiqueta="Estrategia">
          <b>{r.estrategia.clave}</b> {r.estrategia.nombre}
        </Dato>
        <Dato etiqueta="Línea de acción">{r.lineaAccion}</Dato>
      </Bloque>
      <Bloque titulo="3. Programa o actividad">
        <Dato etiqueta="Nombre">{r.nombreActividad}</Dato>
        <Dato etiqueta="Descripción">{r.descripcion}</Dato>
      </Bloque>
      <Bloque titulo="4. Instancias asociadas">
        <Typography>{r.dependenciaAsociada ?? 'No aplica'}</Typography>
      </Bloque>
      <Bloque titulo="5. Cobertura y fechas">
        <Dato etiqueta="Cobertura">
          {r.cobertura === 'ESTATAL'
            ? 'Estatal (todo el estado de Puebla)'
            : `Municipal: ${r.municipios.map((m) => m.nombre).join(', ')}`}
        </Dato>
        <Dato etiqueta="Fechas">
          Del {isoADmy(r.fechaInicio)} al {isoADmy(r.fechaConclusion)}
        </Dato>
      </Bloque>
      <Bloque titulo="6. Población">
        <Dato etiqueta="Población objetivo">{r.poblacionObjetivo}</Dato>
        <Dato etiqueta="Población potencial">
          {r.poblacionPotencial == null ? 'No disponible' : numero(r.poblacionPotencial)}
        </Dato>
        <Dato etiqueta="Población atendida">{numero(r.poblacionAtendida)}</Dato>
      </Bloque>
      <Bloque titulo="7. NNA beneficiados por edad">
        <TablaEdades valores={r.beneficiarios} />
      </Bloque>
      {r.comentarios ? (
        <Bloque titulo="8. Comentarios de la secretaría">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{r.comentarios}</Typography>
        </Bloque>
      ) : null}
    </Stack>
  );
}

function Dato({ etiqueta, children }) {
  return (
    <div>
      <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.6 }}>
        {etiqueta}
      </Typography>
      <Typography sx={{ whiteSpace: 'pre-line' }}>{children}</Typography>
    </div>
  );
}
