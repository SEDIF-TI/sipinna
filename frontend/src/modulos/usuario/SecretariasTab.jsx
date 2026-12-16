import { useCallback, useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import { ApiError } from '../../comun/api/client';
import Cargando from '../../comun/componentes/Cargando';
import Dialogo from '../../comun/componentes/Dialogo';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { Pastilla } from '../../comun/componentes/Estatus';
import Opciones from '../../comun/componentes/Opciones';
import Paginador from '../../comun/componentes/Paginador';
import Tabla from '../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../comun/hooks/usePaginado';
import { useSesion } from '../auth/AuthContext';
import { adminApi } from './api';
import { useAvisar } from '../../comun/avisos/Avisos';
import useAvisoDePantalla from '../../comun/avisos/useAvisoDePantalla';

export default function SecretariasTab() {
  const { token } = useSesion();
  const [error, setError] = useState(null);
  const avisar = useAvisar();
  const [buscar, setBuscar] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todas');
  // { tipo: 'nueva' } | { tipo: 'editar' | 'desactivar', secretaria } | null
  const [modal, setModal] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(null);

  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page) =>
      adminApi.secretarias(token, {
        page,
        size: 10,
        q,
        activo: filtroEstado === 'todas' ? undefined : filtroEstado === 'activas',
      }),
    [token, q, filtroEstado],
  );
  const lista = usePaginado(pedir);

  const terminado = (mensaje) => {
    setModal(null);
    avisar(mensaje);
    setError(null);
    lista.recargar();
  };

  const cambiarEstado = async (s, activo) => {
    setCambiandoEstado(s.id);
    try {
      await adminApi.estadoSecretaria(token, s.id, activo);
      terminado(activo ? `Se activó ${s.nombre}.` : `Se desactivó ${s.nombre}.`);
    } catch (e) {
      setModal(null);
      setError(e.message);
    } finally {
      setCambiandoEstado(null);
    }
  };

  const columnas = [
    { titulo: 'Secretaría', render: (s) => <b>{s.nombre}</b> },
    { titulo: 'Siglas', render: (s) => s.siglas },
    {
      titulo: 'Capturista asignado',
      render: (s) =>
        s.usuarioAsignado ? s.usuarioAsignado : s.activo ? <Pastilla texto="Sin asignar" tono="ambar" /> : '—',
    },
    {
      titulo: 'Estado',
      render: (s) => <Pastilla texto={s.activo ? 'Activa' : 'Inactiva'} tono={s.activo ? 'verde' : 'gris'} />,
    },
    {
      titulo: 'Acciones',
      alinear: 'right',
      render: (s) =>
        s.activo ? (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button size="small" variant="outlined" onClick={() => setModal({ tipo: 'editar', secretaria: s })}>
              Editar
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              onClick={() => setModal({ tipo: 'desactivar', secretaria: s })}
            >
              Desactivar
            </Button>
          </Stack>
        ) : (
          <Button
            size="small"
            variant="outlined"
            color="success"
            loading={cambiandoEstado === s.id}
            onClick={() => cambiarEstado(s, true)}
          >
            Activar
          </Button>
        ),
    },
  ];

  const desactivando = modal?.tipo === 'desactivar' ? modal.secretaria : null;

  useAvisoDePantalla(error ?? lista.error, { tipo: 'error', importante: true });

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <TextField
          size="small"
          label="Buscar"
          placeholder="Nombre o siglas"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
        <Button
          variant="contained"
          startIcon={<AddRounded />}
          sx={{ flexShrink: 0 }}
          onClick={() => {
            setModal({ tipo: 'nueva' });
          }}
        >
          Nueva secretaría
        </Button>
      </Stack>
      <Opciones
        etiqueta="Estado"
        valor={filtroEstado}
        onCambiar={setFiltroEstado}
        opciones={[
          { valor: 'todas', texto: 'Todas' },
          { valor: 'activas', texto: 'Activas' },
          { valor: 'inactivas', texto: 'Inactivas' },
        ]}
      />

      {lista.primeraCarga ? (
        <Cargando />
      ) : (
        <Tabla
          paginadoServidor
          pie={
            <Paginador
              info={lista.info}
              onIr={lista.irA}
              cargando={lista.cargando}
              nombre={['secretaría', 'secretarías']}
            />
          }
          columnas={columnas}
          filas={lista.filas}
          clave={(s) => s.id}
          anchoMinimo={780}
          atenuar={(s) => !s.activo}
          vacio={
            <EstadoVacio
              icono={<ApartmentOutlined fontSize="large" />}
              titulo="Sin resultados"
              texto="Ninguna secretaría coincide con la búsqueda o los filtros."
            />
          }
        />
      )}
      <Typography variant="body2" color="text.secondary">
        Una secretaría inactiva no se puede asignar a un capturista nuevo.
      </Typography>

      {modal?.tipo === 'nueva' || modal?.tipo === 'editar' ? (
        <FormularioSecretaria
          secretaria={modal.tipo === 'editar' ? modal.secretaria : null}
          onCerrar={() => setModal(null)}
          onGuardado={terminado}
        />
      ) : null}

      <Dialogo
        abierto={!!desactivando}
        titulo={desactivando ? `¿Desactivar ${desactivando.nombre}?` : ''}
        ancho="xs"
        onCerrar={() => setModal(null)}
        acciones={
          <>
            <Button onClick={() => setModal(null)}>Cancelar</Button>
            <Button
              variant="contained"
              color="error"
              loading={!!desactivando && cambiandoEstado === desactivando.id}
              onClick={() => cambiarEstado(desactivando, false)}
            >
              Desactivar
            </Button>
          </>
        }
      >
        <Typography>
          Ya no se podrá asignar a capturistas nuevos.
          {desactivando?.usuarioAsignado
            ? ` Su capturista actual (${desactivando.usuarioAsignado}) sigue asignado.`
            : ''}{' '}
          Puedes volver a activarla cuando quieras.
        </Typography>
      </Dialogo>
    </>
  );
}

function FormularioSecretaria({ secretaria, onCerrar, onGuardado }) {
  const { token } = useSesion();
  const nueva = secretaria === null;
  const [nombre, setNombre] = useState(secretaria?.nombre ?? '');
  const [siglas, setSiglas] = useState(secretaria?.siglas ?? '');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    const e = {};
    const datos = { nombre: nombre.trim(), siglas: siglas.trim().toUpperCase() };
    if (!datos.nombre || datos.nombre.length > 150) e.nombre = 'Escribe el nombre (máximo 150 caracteres).';
    if (!datos.siglas || datos.siglas.length > 20) e.siglas = 'Escribe las siglas (máximo 20 caracteres).';
    setErrores(e);
    if (Object.keys(e).length) return;

    setGuardando(true);
    setErrorGeneral(null);
    try {
      const s = nueva
        ? await adminApi.crearSecretaria(token, datos)
        : await adminApi.editarSecretaria(token, secretaria.id, datos);
      onGuardado(nueva ? `Se creó ${s.nombre}.` : `Se guardaron los cambios de ${s.nombre}.`);
    } catch (err) {
      if (err instanceof ApiError && err.detalles) setErrores(err.detalles);
      else setErrorGeneral(err.message);
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      abierto
      titulo={nueva ? 'Nueva secretaría' : 'Editar secretaría'}
      onCerrar={onCerrar}
      acciones={
        <>
          <Button onClick={onCerrar}>Cancelar</Button>
          <Button variant="contained" loading={guardando} onClick={guardar}>
            {nueva ? 'Crear secretaría' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <TextField
        label="Nombre"
        required
        placeholder="ej. Secretaría de Educación"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={!!errores.nombre}
        helperText={errores.nombre ?? 'Máximo 150 caracteres. No puede repetirse.'}
        slotProps={{ htmlInput: { maxLength: 150 } }}
      />
      <TextField
        label="Siglas"
        required
        placeholder="ej. SEP"
        value={siglas}
        onChange={(e) => setSiglas(e.target.value.toUpperCase())}
        error={!!errores.siglas}
        helperText={errores.siglas ?? 'Máximo 20 caracteres. No pueden repetirse.'}
        slotProps={{ htmlInput: { maxLength: 20 } }}
        sx={{ maxWidth: 220 }}
      />
      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}
    </Dialogo>
  );
}
