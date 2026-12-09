import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { adminApi, EventoAuditoria, formatearFecha } from '../../api/admin';
import { useSesion } from '../../auth/AuthContext';
import { dmyAIso } from '../../api/proespinna';
import CampoFecha from '../../components/CampoFecha';
import { Aviso, Boton, Campo } from '../../components/form';
import Paginador from '../../components/Paginador';
import Selector from '../../components/Selector';
import Tabla, { Celda, Columna } from '../../components/Tabla';
import { EstadoVacio } from '../../components/ui';
import { usePaginado, useDiferido } from '../../hooks/usePaginado';
import { colors } from '../../theme';

type Tono = { fondo: string; color: string };

const TONOS: Record<'neutro' | 'exito' | 'alerta' | 'peligro' | 'info', Tono> = {
  neutro: { fondo: '#EEEEF2', color: '#45455A' },
  exito: { fondo: '#E6F4EA', color: '#1E7B34' },
  alerta: { fondo: '#FEF3C7', color: '#92400E' },
  peligro: { fondo: '#FDE2E1', color: '#B3261E' },
  info: { fondo: '#E0ECFF', color: '#1D4ED8' },
};

// Acciones que registra AuditoriaService en el backend.
const ACCIONES: Record<string, { texto: string; tono: keyof typeof TONOS }> = {
  LOGIN_EXITOSO: { texto: 'Inicio de sesión', tono: 'exito' },
  LOGIN_FALLIDO: { texto: 'Inicio de sesión fallido', tono: 'peligro' },
  LOGOUT: { texto: 'Cierre de sesión', tono: 'neutro' },
  SOLICITUD_RECUPERACION: { texto: 'Pidió recuperar contraseña', tono: 'alerta' },
  PASSWORD_RESTABLECIDA: { texto: 'Restableció su contraseña', tono: 'alerta' },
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
const infoAccion = (a: string) =>
  ACCIONES[a] ?? { texto: a.replace(/_/g, ' ').toLowerCase(), tono: 'neutro' as const };

/** "0:0:0:0:0:0:0:1" (IPv6) o "127.0.0.1" = el mismo equipo donde corre el backend. */
const mostrarIp = (ip: string | null) =>
  !ip ? '—' : ['0:0:0:0:0:0:0:1', '::1', '127.0.0.1'].includes(ip) ? 'localhost' : ip;

export default function AuditoriaTab() {
  const { token } = useSesion();
  const [usuario, setUsuario] = useState('');
  const [accion, setAccion] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [fallidos, setFallidos] = useState<number | null>(null);

  const desdeIso = dmyAIso(desde);
  const hastaIso = dmyAIso(hasta);
  const fechaMala = (desde && !desdeIso) || (hasta && !hastaIso);
  const rangoMalo = !!desdeIso && !!hastaIso && hastaIso < desdeIso;

  // El filtro y la paginación los hace el backend.
  const q = useDiferido(usuario.trim());
  const pedir = useCallback(
    (page: number) =>
      adminApi.auditoria(token, {
        page,
        size: 20,
        usuario: q,
        accion: accion || undefined,
        desde: desdeIso ?? undefined,
        hasta: hastaIso ?? undefined,
      }),
    [token, q, accion, desdeIso, hastaIso],
  );
  const lista = usePaginado(fechaMala || rangoMalo ? null : pedir);

  // Inicios de sesión fallidos de los últimos 7 días (solo el total).
  useEffect(() => {
    let cancelado = false;
    const hace7 = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const desde7 = `${hace7.getFullYear()}-${String(hace7.getMonth() + 1).padStart(2, '0')}-${String(hace7.getDate()).padStart(2, '0')}`;
    adminApi
      .auditoria(token, { accion: 'LOGIN_FALLIDO', desde: desde7, size: 1 })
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

  const columnas: Columna<EventoAuditoria>[] = [
    { titulo: 'Fecha', peso: 2, render: (e) => <Celda tenue>{formatearFecha(e.fecha)}</Celda> },
    { titulo: 'Usuario', peso: 2, render: (e) => <Celda fuerte>{e.usuario ?? '—'}</Celda> },
    {
      titulo: 'Acción',
      peso: 2.6,
      render: (e) => {
        const info = infoAccion(e.accion);
        const t = TONOS[info.tono];
        return (
          <View style={[styles.pastilla, { backgroundColor: t.fondo }]}>
            <Text style={[styles.pastillaTexto, { color: t.color }]}>{info.texto}</Text>
          </View>
        );
      },
    },
    { titulo: 'Detalle', peso: 3.4, render: (e) => <Celda tenue={!e.detalle}>{e.detalle ?? '—'}</Celda> },
    { titulo: 'IP', peso: 1.6, render: (e) => <Celda tenue>{mostrarIp(e.ip)}</Celda> },
  ];

  return (
    <View style={styles.contenedor}>
      <View style={styles.barra}>
        <View style={styles.buscar}>
          <Campo etiqueta="Usuario" placeholder="Nombre de usuario" value={usuario} onChangeText={setUsuario} />
        </View>
        <Boton
          variante="secundario"
          texto="Actualizar"
          icono="refresh"
          cargando={lista.cargando && !lista.primeraCarga}
          onPress={lista.recargar}
        />
      </View>
      <View style={styles.filtros}>
        <Selector
          etiqueta="Acción"
          todos="Todas"
          opciones={OPCIONES_ACCION}
          valor={accion}
          onCambiar={setAccion}
        />
        <View style={styles.fecha}>
          <CampoFecha etiqueta="Desde" valor={desde} onCambiar={setDesde} error={desde && !desdeIso ? 'Usa DD/MM/AAAA.' : undefined} />
        </View>
        <View style={styles.fecha}>
          <CampoFecha
            etiqueta="Hasta"
            valor={hasta}
            onCambiar={setHasta}
            minima={desdeIso}
            error={hasta && !hastaIso ? 'Usa DD/MM/AAAA.' : rangoMalo ? 'No puede ser antes de «Desde».' : undefined}
          />
        </View>
      </View>
      {hayFiltros ? (
        <View style={styles.limpiar}>
          <Boton compacto variante="secundario" texto="Limpiar filtros" onPress={limpiar} />
        </View>
      ) : null}

      {fallidos ? (
        <Aviso
          tono="error"
          texto={`En los últimos 7 días hubo ${fallidos} ${fallidos === 1 ? 'inicio de sesión fallido' : 'inicios de sesión fallidos'}.`}
        />
      ) : null}
      {lista.error ? <Aviso tono="error" texto={lista.error} /> : null}

      {lista.primeraCarga ? (
        <ActivityIndicator style={styles.cargando} color={colors.primary} />
      ) : (
        <Tabla
          columnas={columnas}
          filas={lista.filas}
          clave={(e) => e.id}
          anchoMinimo={920}
          vacio={
            <EstadoVacio
              icono="document-text-outline"
              titulo={hayFiltros ? 'Sin resultados' : 'Aún no hay acciones registradas'}
              texto={hayFiltros ? 'Ninguna acción coincide con los filtros.' : 'Aquí aparecerá lo que hagan los usuarios en SIPINNA.'}
            />
          }
        />
      )}
      <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} nombre={['acción', 'acciones']} />
      <Text style={styles.nota}>De la más reciente a la más antigua.</Text>
    </View>
  );
}

const OPCIONES_ACCION = Object.entries(ACCIONES)
  .map(([valor, a]) => ({ valor, texto: a.texto }))
  .sort((a, b) => a.texto.localeCompare(b.texto, 'es'));

const styles = StyleSheet.create({
  contenedor: { gap: 20 },
  barra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16, justifyContent: 'space-between' },
  buscar: { flexGrow: 1, flexBasis: 280, maxWidth: 480 },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  fecha: { flexGrow: 1, flexBasis: 180, maxWidth: 260 },
  limpiar: { alignSelf: 'flex-start' },
  pastilla: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  pastillaTexto: { fontSize: 12, fontWeight: '600' },
  cargando: { paddingVertical: 48 },
  nota: { fontSize: 13, color: colors.textMuted },
});
