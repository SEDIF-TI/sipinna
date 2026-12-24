import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import DoneAllRounded from '@mui/icons-material/DoneAllRounded';
import { formatearFecha, nombreMes } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import Encabezado from '../../../comun/componentes/Encabezado';
import EstadoVacio from '../../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import { Indicador, Indicadores } from '../../../comun/componentes/Indicador';
import Paginador from '../../../comun/componentes/Paginador';
import PestanasPrograma from '../../../comun/componentes/PestanasPrograma';
import Selector from '../../../comun/componentes/Selector';
import Tabla, { DosLineas } from '../../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../../comun/hooks/usePaginado';
import { useSesion } from '../../auth/AuthContext';
import { catalogoApi } from '../../catalogo/api';
import { especialApi, seguimientoEspecialApi } from '../api';

const TITULO = {
  ENVIADO: 'Por revisar',
  OBSERVADO: 'Observados',
  APROBADO: 'Aprobados',
  TODOS: 'Todos los registros enviados',
};

export default function SeguimientoEspecialBandejaScreen() {
  const { token } = useSesion();
  const mensaje = useLocation().state?.mensaje;
  const [resumen, setResumen] = useState(null);
  const [secretarias, setSecretarias] = useState([]);
  const [estrategias, setEstrategias] = useState([]);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState('ENVIADO');
  const [secretariaId, setSecretariaId] = useState('');
  const [estrategiaId, setEstrategiaId] = useState('');
  const [buscar, setBuscar] = useState('');

  useEffect(() => {
    let cancelado = false;
    Promise.all([seguimientoEspecialApi.resumen(token), catalogoApi.secretarias(token), especialApi.estrategias(token)])
      .then(([s, sec, est]) => {
        if (cancelado) return;
        setResumen(s);
        setSecretarias(sec.map((x) => ({ valor: String(x.id), texto: x.nombre })));
        setEstrategias(est.map((x) => ({ valor: String(x.id), texto: `${x.clave}. ${x.nombre}` })));
      })
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [token]);

  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page) =>
      seguimientoEspecialApi.bandeja(token, {
        page,
        size: 10,
        q,
        estatus: filtro === 'TODOS' ? undefined : filtro,
        secretariaId: secretariaId ? Number(secretariaId) : undefined,
        estrategiaId: estrategiaId ? Number(estrategiaId) : undefined,
      }),
    [token, q, filtro, secretariaId, estrategiaId],
  );
  const lista = usePaginado(pedir);

  const columnas = [
    { titulo: 'Secretaría', render: (r) => <b>{r.secretaria.clave || r.secretaria.nombre}</b> },
    {
      titulo: 'Programa o actividad',
      render: (r) => (
        <DosLineas
          principal={r.nombreActividad}
          secundario={`${r.periodo.etiqueta} (${nombreMes(r.mesReportado)}) · por ${r.creadoPor}`}
        />
      ),
    },
    { titulo: 'Línea', render: (r) => r.lineaAccion.split(' ')[0] },
    { titulo: 'NNA', alinear: 'right', render: (r) => r.totalNna.toLocaleString('es-MX') },
    { titulo: 'Enviado', render: (r) => formatearFecha(r.fechaEnvio) },
    { titulo: 'Estatus', render: (r) => <ChipEstatus estatus={r.estatus} revisor /> },
    {
      titulo: 'Acción',
      alinear: 'right',
      render: (r) => {
        const revisar = r.estatus === 'ENVIADO' || r.estatus === 'EN_REVISION';
        return (
          <Button
            size="small"
            variant={revisar ? 'contained' : 'outlined'}
            component={RouterLink}
            to={`/seguimiento/especial/${r.id}`}
          >
            {revisar ? 'Revisar' : 'Ver'}
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Seguimiento de registros"
        subtitulo="Revisa lo que enviaron las secretarías: apruébalo o regrésalo con observaciones."
      />
      <PestanasPrograma base="/seguimiento" actual="especial" />

      {mensaje ? <Alert severity="success">{mensaje}</Alert> : null}
      {error || lista.error ? <Alert severity="error">{error ?? lista.error}</Alert> : null}

      <Indicadores>
        <Indicador
          titulo="Por revisar"
          valor={resumen?.porRevisar}
          color="info.main"
          activo={filtro === 'ENVIADO'}
          onClick={() => setFiltro('ENVIADO')}
        />
        <Indicador
          titulo="Observados"
          valor={resumen?.observados}
          color="error.main"
          activo={filtro === 'OBSERVADO'}
          onClick={() => setFiltro('OBSERVADO')}
        />
        <Indicador
          titulo="Aprobados"
          valor={resumen?.aprobados}
          color="success.main"
          activo={filtro === 'APROBADO'}
          onClick={() => setFiltro('APROBADO')}
        />
        <Indicador
          titulo="Todos los enviados"
          valor={resumen ? resumen.total - resumen.borradores : undefined}
          activo={filtro === 'TODOS'}
          onClick={() => setFiltro('TODOS')}
        />
      </Indicadores>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField
          size="small"
          label="Buscar"
          placeholder="Nombre, descripción, línea de acción o población objetivo"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          sx={{ flex: '2 1 280px' }}
        />
        <Selector
          etiqueta="Secretaría"
          todos="Todas"
          opciones={secretarias}
          valor={secretariaId}
          onCambiar={setSecretariaId}
        />
        <Selector
          etiqueta="Estrategia"
          todos="Todas"
          opciones={estrategias}
          valor={estrategiaId}
          onCambiar={setEstrategiaId}
        />
      </Stack>

      <Typography variant="h3">
        {TITULO[filtro]}
        {lista.info ? ` (${lista.info.totalElements})` : ''}
      </Typography>
      {lista.primeraCarga ? (
        <Cargando />
      ) : (
        <Tabla
          columnas={columnas}
          filas={lista.filas}
          clave={(r) => r.id}
          anchoMinimo={960}
          vacio={
            <EstadoVacio
              icono={<DoneAllRounded fontSize="large" />}
              titulo={filtro === 'ENVIADO' ? 'No hay nada por revisar' : 'Sin registros'}
              texto={
                filtro === 'ENVIADO'
                  ? 'Cuando una secretaría envíe un registro, aparecerá aquí.'
                  : 'Ningún registro coincide con los filtros.'
              }
            />
          }
        />
      )}
      <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} />
    </>
  );
}
