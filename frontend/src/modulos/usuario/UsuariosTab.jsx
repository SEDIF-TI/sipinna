import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';

// Sin letras que se confunden (0/O, 1/l/I) para que se pueda dictar o copiar a mano.
const LETRAS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Contraseña aleatoria de 12 caracteres con el generador seguro del navegador. */
function generarPassword() {
  const azar = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(azar, (n) => LETRAS[n % LETRAS.length]).join('');
}
import PersonSearchOutlined from '@mui/icons-material/PersonSearchOutlined';
import { ApiError } from '../../comun/api/client';
import { todasLasPaginas } from '../../comun/api/pagina';
import { formatearFecha } from '../../comun/fechas';
import Cargando from '../../comun/componentes/Cargando';
import Dialogo from '../../comun/componentes/Dialogo';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { Pastilla } from '../../comun/componentes/Estatus';
import Opciones from '../../comun/componentes/Opciones';
import Paginador from '../../comun/componentes/Paginador';
import Tabla, { DosLineas } from '../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../comun/hooks/usePaginado';
import { useSesion } from '../auth/AuthContext';
import { nombreDelRol, ROLES } from '../auth/roles';
import { adminApi } from './api';
import { useAvisar } from '../../comun/avisos/Avisos';
import useAvisoDePantalla from '../../comun/avisos/useAvisoDePantalla';

export default function UsuariosTab() {
  const { token, usuario: yo } = useSesion();
  const [secretarias, setSecretarias] = useState([]);
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState(null);
  const avisar = useAvisar();
  const [buscar, setBuscar] = useState('');
  const [filtroRol, setFiltroRol] = useState('TODOS');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  // Qué diálogo está abierto: { tipo: 'nuevo' } | { tipo: 'editar' | 'desactivar', usuario } | null
  const [modal, setModal] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(null);

  // El filtro y la paginación los hace el backend.
  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page) =>
      adminApi.usuarios(token, {
        page,
        size: 10,
        q,
        rol: filtroRol === 'TODOS' ? ROLES.USUARIO : filtroRol,
        activo: filtroEstado === 'todos' ? undefined : filtroEstado === 'activos',
      }),
    [token, q, filtroRol, filtroEstado],
  );
  const lista = usePaginado(pedir);

  // Roles y todas las secretarías (para el formulario).
  const cargarCatalogos = useCallback(
    () =>
      Promise.all([todasLasPaginas((page, size) => adminApi.secretarias(token, { page, size })), adminApi.roles(token)])
        .then(([s, r]) => {
          setSecretarias(s);
          setRoles(r);
        })
        .catch((e) => setError(e.message)),
    [token],
  );

  useEffect(() => {
    cargarCatalogos();
  }, [cargarCatalogos]);

  const terminado = async (mensaje) => {
    setModal(null);
    avisar(mensaje);
    setError(null);
    lista.recargar();
    await cargarCatalogos();
  };

  const cambiarEstado = async (u, activo) => {
    setCambiandoEstado(u.id);
    try {
      await adminApi.estadoUsuario(token, u.id, activo);
      await terminado(activo ? `Se activó a ${u.username}.` : `Se desactivó a ${u.username}.`);
    } catch (e) {
      setModal(null);
      setError(e.message);
    } finally {
      setCambiandoEstado(null);
    }
  };

  const columnas = [
    {
      titulo: 'Usuario',
      render: (u) => <DosLineas principal={`${u.username}${u.id === yo.id ? ' (tú)' : ''}`} secundario={u.correo} />,
    },
    { titulo: 'Rol', render: (u) => nombreDelRol(u.rol) },
    { titulo: 'Secretaría', render: (u) => u.secretaria ?? '—' },
    { titulo: 'Último acceso', render: (u) => formatearFecha(u.ultimoAcceso) },
    {
      titulo: 'Estado',
      render: (u) => <Pastilla texto={u.activo ? 'Activo' : 'Inactivo'} tono={u.activo ? 'verde' : 'gris'} />,
    },
    {
      titulo: 'Acciones',
      alinear: 'right',
      render: (u) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          {/* También en inactivos: conservan su secretaría y hay que poder cambiarla. */}
          <Button size="small" variant="outlined" onClick={() => setModal({ tipo: 'editar', usuario: u })}>
            Editar
          </Button>
          {u.id === yo.id ? null : u.activo ? (
            <Button
              size="small"
              variant="outlined"
              color="error"
              onClick={() => setModal({ tipo: 'desactivar', usuario: u })}
            >
              Desactivar
            </Button>
          ) : (
            <Button
              size="small"
              variant="outlined"
              color="success"
              loading={cambiandoEstado === u.id}
              onClick={() => cambiarEstado(u, true)}
            >
              Activar
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  useAvisoDePantalla(error ?? lista.error, { tipo: 'error', importante: true });

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <TextField
          size="small"
          label="Buscar"
          placeholder="Usuario o correo"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
        <Button
          variant="contained"
          startIcon={<AddRounded />}
          sx={{ flexShrink: 0 }}
          onClick={() => {
            setModal({ tipo: 'nuevo' });
          }}
        >
          Nuevo usuario
        </Button>
      </Stack>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <Opciones
          etiqueta="Rol"
          valor={filtroRol}
          onCambiar={setFiltroRol}
          opciones={[{ valor: 'TODOS', texto: 'Todos' }, ...roles.filter((r) => r !== ROLES.ADMINISTRADOR && r !== ROLES.SUPERADMINISTRADOR).map((r) => ({ valor: r, texto: nombreDelRol(r) }))]}
        />
        <Opciones
          etiqueta="Estado"
          valor={filtroEstado}
          onCambiar={setFiltroEstado}
          opciones={[
            { valor: 'todos', texto: 'Todos' },
            { valor: 'activos', texto: 'Activos' },
            { valor: 'inactivos', texto: 'Inactivos' },
          ]}
        />
      </Stack>

      {lista.primeraCarga ? (
        <Cargando />
      ) : (
        <Tabla
          paginadoServidor
          pie={
            <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} nombre={['usuario', 'usuarios']} />
          }
          columnas={columnas}
          filas={lista.filas}
          clave={(u) => u.id}
          anchoMinimo={900}
          atenuar={(u) => !u.activo}
          vacio={
            <EstadoVacio
              icono={<PersonSearchOutlined fontSize="large" />}
              titulo="Sin resultados"
              texto="Ningún usuario coincide con la búsqueda o los filtros."
            />
          }
        />
      )}
      <Typography variant="body2" color="text.secondary">
        No puedes cambiar tu propio rol ni desactivar tu propia cuenta.
      </Typography>

      {modal?.tipo === 'nuevo' || modal?.tipo === 'editar' ? (
        <FormularioUsuario
          usuario={modal.tipo === 'editar' ? modal.usuario : null}
          esYo={modal.tipo === 'editar' && modal.usuario.id === yo.id}
          roles={roles}
          secretarias={secretarias}
          onCerrar={() => setModal(null)}
          onGuardado={terminado}
        />
      ) : null}

      <Dialogo
        abierto={modal?.tipo === 'desactivar'}
        titulo={modal?.tipo === 'desactivar' ? `¿Desactivar a ${modal.usuario.username}?` : ''}
        ancho="xs"
        onCerrar={() => setModal(null)}
        acciones={
          <>
            <Button onClick={() => setModal(null)}>Cancelar</Button>
            <Button
              variant="contained"
              color="error"
              loading={modal?.tipo === 'desactivar' && cambiandoEstado === modal.usuario.id}
              onClick={() => cambiarEstado(modal.usuario, false)}
            >
              Desactivar
            </Button>
          </>
        }
      >
        <Typography>
          Ya no podrá iniciar sesión. Su información se conserva y puedes volver a activarlo cuando quieras.
        </Typography>
      </Dialogo>
    </>
  );
}

const USUARIO_VALIDO = /^[a-zA-Z0-9._-]{3,50}$/;
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FormularioUsuario({ usuario, esYo, roles, secretarias, onCerrar, onGuardado }) {
  const { token } = useSesion();
  const nuevo = usuario === null;
  const [username, setUsername] = useState(usuario?.username ?? '');
  const [correo, setCorreo] = useState(usuario?.correo ?? '');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [rol, setRol] = useState(usuario?.rol ?? ROLES.USUARIO);
  const [secretariaId, setSecretariaId] = useState(usuario?.secretariaId ?? '');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const llevaSecretaria = rol === ROLES.USUARIO;
  // Activas y libres (o la que ya tiene este usuario).
  const disponibles = secretarias.filter(
    (s) => s.activo && (!s.usuarioAsignado || s.usuarioAsignado === usuario?.username),
  );

  const validar = () => {
    const e = {};
    if (nuevo && !USUARIO_VALIDO.test(username.trim()))
      e.username = 'De 3 a 50 caracteres: letras, números, punto, guion o guion bajo.';
    if (!CORREO_VALIDO.test(correo.trim())) e.correo = 'Escribe un correo válido.';
    if (nuevo && (password.length < 8 || password.length > 72)) e.password = 'Debe tener entre 8 y 72 caracteres.';
    if (!rol) e.rol = 'Elige un rol.';
    if (llevaSecretaria && !secretariaId) e.secretariaId = 'Elige la secretaría del capturista.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const guardar = async () => {
    if (!validar()) return;
    setGuardando(true);
    setErrorGeneral(null);
    const secretaria = llevaSecretaria ? Number(secretariaId) : null;
    try {
      if (nuevo) {
        const u = await adminApi.crearUsuario(token, {
          username: username.trim(),
          correo: correo.trim(),
          password,
          rol,
          secretariaId: secretaria,
        });
        onGuardado(`Se creó el usuario ${u.username}.`);
      } else {
        const u = await adminApi.editarUsuario(token, usuario.id, {
          correo: correo.trim(),
          rol,
          secretariaId: secretaria,
        });
        onGuardado(`Se guardaron los cambios de ${u.username}.`);
      }
    } catch (e) {
      if (e instanceof ApiError && e.detalles) setErrores(e.detalles);
      else setErrorGeneral(e.message);
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      abierto
      titulo={nuevo ? 'Nuevo usuario' : 'Editar usuario'}
      onCerrar={onCerrar}
      acciones={
        <>
          <Button onClick={onCerrar}>Cancelar</Button>
          <Button variant="contained" loading={guardando} onClick={guardar}>
            {nuevo ? 'Crear usuario' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <TextField
        label="Nombre de usuario"
        required
        placeholder="ej. juan.perez"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        disabled={!nuevo}
        autoComplete="off"
        error={!!errores.username}
        helperText={
          errores.username ??
          (nuevo
            ? '3 a 50 caracteres: letras, números, punto, guion y guion bajo. No se puede cambiar después.'
            : undefined)
        }
      />
      <TextField
        label="Correo electrónico"
        required
        type="email"
        placeholder="ejemplo@correo.gob.mx"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        error={!!errores.correo}
        helperText={errores.correo}
      />
      {nuevo ? (
        <TextField
          label="Contraseña inicial"
          required
          type={verPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!errores.password}
          helperText={
            errores.password ??
            'Compártela con la persona por un medio seguro y pídele que la cambie al entrar (menú de su cuenta).'
          }
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <Button
                    size="small"
                    onClick={() => {
                      setPassword(generarPassword());
                      setVerPassword(true);
                    }}
                  >
                    Generar segura
                  </Button>
                </InputAdornment>
              ),
            },
          }}
        />
      ) : null}
      <Opciones
        etiqueta="Rol *"
        valor={rol}
        onCambiar={setRol}
        deshabilitado={esYo}
        error={errores.rol}
        ayuda={esYo ? 'No puedes cambiar tu propio rol.' : undefined}
        opciones={roles.map((r) => ({ valor: r, texto: nombreDelRol(r) }))}
      />
      {llevaSecretaria ? (
        <TextField
          select
          label="Secretaría"
          required
          value={secretariaId}
          onChange={(e) => setSecretariaId(e.target.value)}
          error={!!errores.secretariaId}
          helperText={
            errores.secretariaId ??
            (disponibles.length ? undefined : 'No hay secretarías libres. Crea una nueva en la pestaña Secretarías.')
          }
        >
          {disponibles.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.nombre} ({s.siglas})
            </MenuItem>
          ))}
        </TextField>
      ) : null}
      <Alert severity="info">
        Solo el rol Capturista lleva secretaría, y cada secretaría tiene un solo capturista. Aquí solo aparecen las
        secretarías activas y libres.
      </Alert>
      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}
    </Dialogo>
  );
}
