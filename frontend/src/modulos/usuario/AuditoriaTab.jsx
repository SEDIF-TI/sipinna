import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { formatearFecha } from '../../comun/fechas';
import CampoFecha from '../../comun/componentes/CampoFecha';
import Cargando from '../../comun/componentes/Cargando';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import Paginador from '../../comun/componentes/Paginador';
import Selector from '../../comun/componentes/Selector';
import Tabla from '../../comun/componentes/Tabla';
import { useDiferido, usePaginado } from '../../comun/hooks/usePaginado';
import { useSesion } from '../auth/AuthContext';
import { adminApi } from './api';

const TONOS = {
  neutro: ['#EEEEF2', '#45455A'],
  exito: ['#E6F4EA', '#1E7B34'],
  alerta: ['#FEF3C7', '#92400E'],
  peligro: ['#FDE2E1', '#B3261E'],
  info: ['#E0ECFF', '#1D4ED8'],
};

// Acciones que registra AuditoriaService en el backend.
const ACCIONES = {
  LOGIN_EXITOSO: { texto: 'Inicio de sesión', tono: 'exito' },
  LOGIN_FALLIDO: { texto: 'Inicio de sesión fallido', tono: 'peligro' },
  LOGOUT: { texto: 'Cierre de sesión', tono: 'neutro' },
  SOLICITUD_RECUPERACION: { texto: 'Pidió recuperar contraseña', tono: 'alerta' },
  PASSWORD_RESTABLECIDA: { texto: 'Restableció su contraseña', tono: 'alerta' },
  PASSWORD_CAMBIADA: { texto: 'Cambió su contraseña', tono: 'info' },
  CAMBIO_PASSWORD_FALLIDO: { texto: 'Cambio de contraseña fallido', tono: 'peligro' },
  USUARIO_CREADO: { texto: 'Usuario creado', tono: 'info' },
  USUARIO_EDITADO: { texto: 'Usuario editado', tono: 'info' },
  USUARIO_ACTIVADO: { texto: 'Usuario activado', tono: 'exito' },
  USUARIO_DESACTIVADO: { texto: 'Usuario desactivado', tono: 'peligro' },
  SECRETARIA_CREADA: { texto: 'Secretaría creada', tono: 'info' },
  SECRETARIA_EDITADA: { texto: 'Secretaría editada', tono: 'info' },
  SECRETARIA_ACTIVADA: { texto: 'Secretaría activada', tono: 'exito' },
  SECRETARIA_DESACTIVADA: { texto: 'Secretaría desactivada', tono: 'peligro' },
  PERIODO_CREADO: { texto: 'Periodo creado', tono: 'info' },
  PERIODO_ABIERTO: { texto: 'Periodo abierto', tono: 'exito' },
  PERIODO_CERRADO: { texto: 'Periodo cerrado', tono: 'peligro' },
  REGISTRO_CREADO: { texto: 'Registro creado', tono: 'info' },
  REGISTRO_EDITADO: { texto: 'Registro editado', tono: 'info' },
  REGISTRO_ENVIADO: { texto: 'Registro enviado', tono: 'exito' },
  REGISTRO_REENVIADO: { texto: 'Registro reenviado', tono: 'exito' },
  REGISTRO_ELIMINADO: { texto: 'Registro eliminado', tono: 'peligro' },
  REGISTRO_OBSERVADO: { texto: 'Registro observado', tono: 'alerta' },
  REGISTRO_APROBADO: { texto: 'Registro aprobado', tono: 'exito' },
};

/** Si el backend agrega una acción nueva, se muestra con su clave tal cual. */
const infoAccion = (a) => ACCIONES[a] ?? { texto: a.replace(/_/g, ' ').toLowerCase(), tono: 'neutro' };

/** "0:0:0:0:0:0:0:1" (IPv6) o "127.0.0.1" = el mismo equipo donde corre el backend. */
const mostrarIp = (ip) => (!ip ? '—' : ['0:0:0:0:0:0:0:1', '::1', '127.0.0.1'].includes(ip) ? 'localhost' : ip);

const OPCIONES_ACCION = Object.entries(ACCIONES)
  .map(([valor, a]) => ({ valor, texto: a.texto }))
  .sort((a, b) => a.texto.localeCompare(b.texto, 'es'));

export default function AuditoriaTab() {
  const { token } = useSesion();
  const [usuario, setUsuario] = useState('');
  const [accion, setAccion] = useState('');
  const [desde, setDesde] = useState(''); // AAAA-MM-DD
  const [hasta, setHasta] = useState('');
  const [fallidos, setFallidos] = useState(null);
  const rangoMalo = !!desde && !!hasta && hasta < desde;

  // El filtro y la paginación los hace el backend.
  const q = useDiferido(usuario.trim());
  const pedir = useCallback(
    (page) =>
      adminApi.auditoria(token, {
        page,
        size: 20,
        usuario: q,
        accion: accion || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
      }),
    [token, q, accion, desde, hasta],
  );
  const lista = usePaginado(rangoMalo ? null : pedir);

  // Inicios de sesión fallidos de los últimos 7 días (solo el total).
  useEffect(() => {
    let cancelado = false;
    const hace7 = new Date(Date.now() - 7 * 24 * 3600 * 1000).toLocaleDateString('en-CA'); // en-CA = AAAA-MM-DD
    adminApi
      .auditoria(token, { accion: 'LOGIN_FALLIDO', desde: hace7, size: 1 })
      .then((p) => !cancelado && setFallidos(p.page.totalElements))
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [token, lista.info?.totalElements]);

  const hayFiltros = !!(usuario || accion || desde || hasta);
  const limpiar = () => {
    setUsuario('');
    setAccion('');
    setDesde('');
    setHasta('');
  };

  const columnas = [
    { titulo: 'Fecha', render: (e) => formatearFecha(e.fecha) },
    { titulo: 'Usuario', render: (e) => <b>{e.usuario ?? '—'}</b> },
    {
      titulo: 'Acción',
      render: (e) => {
        const info = infoAccion(e.accion);
        const [fondo, color] = TONOS[info.tono];
        return <Chip size="small" label={info.texto} sx={{ bgcolor: fondo, color }} />;
      },
    },
    { titulo: 'Detalle', render: (e) => e.detalle ?? '—' },
    { titulo: 'IP', render: (e) => mostrarIp(e.ip) },
  ];

  return (
    <>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}>
        <TextField
          size="small"
          label="Usuario"
          placeholder="Nombre de usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          sx={{ flex: '1 1 200px' }}
        />
        <Selector etiqueta="Acción" todos="Todas" opciones={OPCIONES_ACCION} valor={accion} onCambiar={setAccion} />
        <Stack direction="row" spacing={2} sx={{ flex: '1 1 320px' }}>
          <CampoFecha etiqueta="Desde" valor={desde} onCambiar={setDesde} />
          <CampoFecha
            etiqueta="Hasta"
            valor={hasta}
            onCambiar={setHasta}
            minima={desde}
            error={rangoMalo ? 'No puede ser antes de «Desde».' : undefined}
          />
        </Stack>
      </Stack>
      <Stack direction="row" spacing={1}>
        <Button
          variant="outlined"
          startIcon={<RefreshRounded />}
          loading={lista.cargando && !lista.primeraCarga}
          onClick={lista.recargar}
        >
          Actualizar
        </Button>
        {hayFiltros ? <Button onClick={limpiar}>Limpiar filtros</Button> : null}
      </Stack>

      {fallidos ? (
        <Alert severity="warning">
          En los últimos 7 días hubo {fallidos}{' '}
          {fallidos === 1 ? 'inicio de sesión fallido' : 'inicios de sesión fallidos'}.
        </Alert>
      ) : null}
      {lista.error ? <Alert severity="error">{lista.error}</Alert> : null}

      {lista.primeraCarga ? (
        <Cargando />
      ) : (
        <Tabla
          paginadoServidor
          pie={
            <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} nombre={['acción', 'acciones']} />
          }
          columnas={columnas}
          filas={lista.filas}
          clave={(e) => e.id}
          anchoMinimo={920}
          vacio={
            <EstadoVacio
              icono={<ReceiptLongOutlined fontSize="large" />}
              titulo={hayFiltros ? 'Sin resultados' : 'Aún no hay acciones registradas'}
              texto={
                hayFiltros
                  ? 'Ninguna acción coincide con los filtros.'
                  : 'Aquí aparecerá lo que hagan los usuarios en SIPINNA.'
              }
            />
          }
        />
      )}
      <Typography variant="body2" color="text.secondary">
        De la más reciente a la más antigua.
      </Typography>
    </>
  );
}
