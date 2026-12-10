import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useLocation, useSearchParams } from 'react-router';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import { ESTATUS } from '../../../comun/estatus';
import { formatearFecha, isoADmy, nombreMes } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import Dialogo from '../../../comun/componentes/Dialogo';
import Encabezado from '../../../comun/componentes/Encabezado';
import EstadoVacio from '../../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import Opciones from '../../../comun/componentes/Opciones';
import Paginador from '../../../comun/componentes/Paginador';
import PestanasPrograma from '../../../comun/componentes/PestanasPrograma';
import Tabla, { DosLineas } from '../../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../../comun/hooks/usePaginado';
import { useSesion } from '../../auth/AuthContext';
import { ROLES } from '../../auth/roles';
import { catalogoApi } from '../../catalogo/api';
import { proespinnaApi } from '../api';

const TEXTO_ABRIR = { OBSERVADO: 'Corregir', BORRADOR: 'Continuar' };

export default function CapturaListaScreen() {
  const { token, usuario } = useSesion();
  const ubicacion = useLocation();
  const [params] = useSearchParams();
  // Sin secretaría el backend rechaza la captura: ni se piden los registros.
  const sinSecretaria = !usuario.secretaria;
  const [periodos, setPeriodos] = useState(null);
  const [error, setError] = useState(null);
  // Mensaje que deja el formulario al enviar (navigate(..., { state: { mensaje } })).
  const [exito, setExito] = useState(ubicacion.state?.mensaje ?? null);
  const [filtro, setFiltro] = useState(ESTATUS[params.get('estatus')] ? params.get('estatus') : 'TODOS');
  const [periodoId, setPeriodoId] = useState(0);
  const [buscar, setBuscar] = useState('');
  const [eliminar, setEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    if (sinSecretaria) return;
    let cancelado = false;
    catalogoApi
      .periodosAbiertos(token)
      .then((p) => !cancelado && setPeriodos(p))
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [sinSecretaria, token]);

  // El filtro y la paginación los hace el backend.
  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page) =>
      proespinnaApi.misRegistros(token, {
        page,
        size: 10,
        q,
        estatus: filtro === 'TODOS' ? undefined : filtro,
        periodoId: periodoId || undefined,
      }),
    [token, q, filtro, periodoId],
  );
  const lista = usePaginado(sinSecretaria ? null : pedir);
  const hayFiltros = filtro !== 'TODOS' || !!periodoId || !!q;

  // Periodos abiertos + los que aparecen en la página (pueden estar ya cerrados).
  const periodosFiltro = useMemo(() => {
    const m = new Map();
    (periodos ?? []).forEach((p) => m.set(p.id, p.etiqueta));
    lista.filas.forEach((r) => m.set(r.periodo.id, r.periodo.etiqueta));
    return [...m.entries()].map(([valor, texto]) => ({ valor, texto }));
  }, [periodos, lista.filas]);

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      await proespinnaApi.eliminar(token, eliminar.id);
      setExito('Se eliminó el borrador.');
      lista.recargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setEliminar(null);
      setEliminando(false);
    }
  };

  const columnas = [
    {
      titulo: 'Programa o actividad',
      render: (r) => (
        <DosLineas
          principal={r.nombreActividad}
          secundario={
            r.fechaEnvio
              ? `Enviado ${formatearFecha(r.fechaEnvio)}`
              : `Actualizado ${formatearFecha(r.fechaActualizacion ?? r.fechaCreacion)}`
          }
        />
      ),
    },
    { titulo: 'Estrategia', render: (r) => r.estrategia.clave },
    {
      titulo: 'Periodo',
      render: (r) => <DosLineas principal={r.periodo.etiqueta} secundario={nombreMes(r.mesReportado)} />,
    },
    { titulo: 'NNA', alinear: 'right', render: (r) => r.totalNna.toLocaleString('es-MX') },
    { titulo: 'Estatus', render: (r) => <ChipEstatus estatus={r.estatus} /> },
    {
      titulo: 'Acciones',
      alinear: 'right',
      render: (r) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" variant="outlined" component={RouterLink} to={`/captura/${r.id}`}>
            {TEXTO_ABRIR[r.estatus] ?? 'Ver'}
          </Button>
          {r.estatus === 'BORRADOR' ? (
            <Button size="small" variant="outlined" color="error" onClick={() => setEliminar(r)}>
              Eliminar
            </Button>
          ) : null}
        </Stack>
      ),
    },
  ];

  const encabezado = (accion) => (
    <>
      <Encabezado
        titulo="Captura PROESPINNA"
        subtitulo="Acciones de tu secretaría a favor de niñas, niños y adolescentes, por trimestre."
        accion={accion}
      />
      <PestanasPrograma base="/captura" actual="proespinna" />
    </>
  );

  if (sinSecretaria) {
    return (
      <>
        {encabezado()}
        <Alert severity="info">
          {usuario.rol === ROLES.SUPERADMINISTRADOR
            ? 'La captura la hace el capturista de cada secretaría. Tu cuenta de superadministrador no tiene una secretaría asignada, por eso aquí no puedes registrar acciones.'
            : 'Tu cuenta no tiene una secretaría asignada. Pide al administrador que te asigne una para poder capturar.'}
        </Alert>
      </>
    );
  }

  return (
    <>
      {encabezado(
        periodos?.length ? (
          <Button variant="contained" startIcon={<AddRounded />} component={RouterLink} to="/captura/nuevo">
            Nuevo registro
          </Button>
        ) : null,
      )}

      {periodos ? (
        periodos.length ? (
          <Alert severity="success">
            Periodo abierto:{' '}
            {periodos.map((p) => `${p.etiqueta} (del ${isoADmy(p.fechaInicio)} al ${isoADmy(p.fechaFin)})`).join(' · ')}
          </Alert>
        ) : (
          <Alert severity="info">
            No hay ningún periodo de captura abierto. Cuando la Secretaría Ejecutiva abra un trimestre podrás registrar
            acciones.
          </Alert>
        )
      ) : null}
      {exito ? (
        <Alert severity="success" onClose={() => setExito(null)}>
          {exito}
        </Alert>
      ) : null}
      {error || lista.error ? <Alert severity="error">{error ?? lista.error}</Alert> : null}

      <TextField
        label="Buscar"
        placeholder="Nombre, descripción o acción puntual"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
      />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <Opciones
          etiqueta="Estatus"
          valor={filtro}
          onCambiar={setFiltro}
          opciones={[
            { valor: 'TODOS', texto: 'Todos' },
            ...Object.keys(ESTATUS).map((e) => ({ valor: e, texto: ESTATUS[e].texto })),
          ]}
        />
        {periodosFiltro.length > 1 ? (
          <Opciones
            etiqueta="Periodo"
            valor={periodoId}
            onCambiar={setPeriodoId}
            opciones={[{ valor: 0, texto: 'Todos' }, ...periodosFiltro]}
          />
        ) : null}
      </Stack>

      {lista.primeraCarga ? (
        <Cargando />
      ) : (
        <Tabla
          columnas={columnas}
          filas={lista.filas}
          clave={(r) => r.id}
          anchoMinimo={900}
          vacio={
            <EstadoVacio
              icono={<EditNoteOutlined fontSize="large" />}
              titulo={hayFiltros ? 'Sin resultados' : 'Aún no tienes registros'}
              texto={
                hayFiltros
                  ? 'Ningún registro coincide con la búsqueda o los filtros.'
                  : 'Usa «Nuevo registro» para capturar la primera acción de tu secretaría.'
              }
            />
          }
        />
      )}
      <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} />
      <Typography variant="body2" color="text.secondary">
        Solo puedes editar los registros en Borrador u Observado, y eliminar los que están en Borrador.
      </Typography>

      <Dialogo
        abierto={!!eliminar}
        titulo="¿Eliminar este borrador?"
        ancho="xs"
        onCerrar={() => setEliminar(null)}
        acciones={
          <>
            <Button onClick={() => setEliminar(null)}>Cancelar</Button>
            <Button variant="contained" color="error" loading={eliminando} onClick={confirmarEliminar}>
              Eliminar
            </Button>
          </>
        }
      >
        <Typography>
          Se borrará «{eliminar?.nombreActividad}» y lo que hayas capturado. Esta acción no se puede deshacer.
        </Typography>
      </Dialogo>
    </>
  );
}
