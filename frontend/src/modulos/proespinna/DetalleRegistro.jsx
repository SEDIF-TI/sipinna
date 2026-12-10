import {
  Box,
  Card,
  CardContent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { isoADmy, nombreMes } from '../../comun/fechas';
import Bloque from '../../comun/componentes/Bloque';
import { EDADES, FILAS_BENEFICIARIOS } from './api';

/** Registro PROESPINNA en solo lectura (lo usan seguimiento y consulta). */
export default function DetalleRegistro({ registro: r }) {
  return (
    <Stack spacing={2}>
      <Bloque titulo="1. Periodo">
        <Dato etiqueta="Periodo">
          {r.periodo.etiqueta}
          {r.mesReportado ? ` · mes reportado: ${nombreMes(r.mesReportado)}` : ''}
        </Dato>
      </Bloque>

      <Bloque titulo="2. Objetivo, estrategia y acción puntual">
        {r.objetivo ? (
          <Dato etiqueta="Objetivo prioritario">
            {r.objetivo.clave}. {r.objetivo.nombre}
          </Dato>
        ) : null}
        <Dato etiqueta="Estrategia">
          <b>{r.estrategia.clave}</b> {r.estrategia.nombre}
        </Dato>
        <Dato etiqueta="Acción puntual">{r.accionPuntual}</Dato>
      </Bloque>

      <Bloque titulo="3. Acción realizada">
        <Dato etiqueta="Programa o actividad">{r.nombreActividad}</Dato>
        <Dato etiqueta="Descripción">{r.descripcion}</Dato>
        <Dato etiqueta="Número de actividades">{(r.numeroActividades ?? 1).toLocaleString('es-MX')}</Dato>
      </Bloque>

      <Bloque titulo="4. Dependencias asociadas">
        {r.asociadas?.length ? (
          <Dato etiqueta="Del catálogo">{r.asociadas.map((a) => a.nombre).join('; ')}</Dato>
        ) : null}
        {r.otrasAsociadas ? <Dato etiqueta="Otros">{r.otrasAsociadas}</Dato> : null}
        {!r.asociadas?.length && !r.otrasAsociadas ? (
          <Typography>{r.dependenciaAsociada ?? 'No aplica'}</Typography>
        ) : null}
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

      <Bloque titulo="6. Población beneficiada">
        <TablaPoblacion valores={r.beneficiarios} total={r.totalNna} />
      </Bloque>

      {r.comentarios ? (
        <Bloque titulo="7. Comentarios de la secretaría">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{r.comentarios}</Typography>
        </Bloque>
      ) : null}
    </Stack>
  );
}

/** NNA por sexo y rango de edad, en solo lectura. */
export function TablaPoblacion({ valores, total }) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 460 }}>
        <TableHead>
          <TableRow>
            <TableCell>Sexo</TableCell>
            {EDADES.map((e) => (
              <TableCell key={e} align="right">
                {e.replace(' a ', '–')}
              </TableCell>
            ))}
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {FILAS_BENEFICIARIOS.map((f) => (
            <TableRow key={f.titulo}>
              <TableCell sx={{ fontWeight: 600 }}>{f.titulo}</TableCell>
              {f.claves.map((c) => (
                <TableCell key={c} align="right">
                  {valores[c]}
                </TableCell>
              ))}
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {f.claves.reduce((t, c) => t + valores[c], 0)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end', alignItems: 'baseline', mt: 1.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Total de NNA beneficiados
        </Typography>
        <Typography sx={{ fontSize: 24, fontWeight: 700, color: 'primary.main' }}>
          {total.toLocaleString('es-MX')}
        </Typography>
      </Stack>
    </Box>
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
