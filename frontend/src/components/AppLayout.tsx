import { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSesion } from '../auth/AuthContext';
import { nombreDelRol } from '../auth/types';
import { iconoDeRuta, RutaPrivada, rutasDelUsuario, tituloDeRuta } from '../navigation/rutas';
import { colors } from '../theme';

type Props = {
  ruta: RutaPrivada;
  onNavegar: (ruta: RutaPrivada) => void;
  children: ReactNode;
};

const ANCHO_ESCRITORIO = 900;

/**
 * Iniciales para el avatar: "juan.perez" → "JP", "superadmin" → "S",
 * "maria_lopez@dif.gob.mx" → "ML". Sin letras, un ícono genérico.
 */
function inicialesDe(username: string): string {
  const partes = username
    .split('@')[0]
    .split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/)
    .filter(Boolean);
  return partes
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toLocaleUpperCase('es-MX');
}

export default function AppLayout({ ruta, onNavegar, children }: Props) {
  const { usuario, modulos, cerrarSesion } = useSesion();
  const { width } = useWindowDimensions();
  const escritorio = width >= ANCHO_ESCRITORIO;
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  // Alto del encabezado, para abrir el menú del avatar justo debajo.
  const [altoEncabezado, setAltoEncabezado] = useState(64);

  const rutas = rutasDelUsuario(modulos, usuario.rol);
  const rol = nombreDelRol(usuario.rol);
  const iniciales = inicialesDe(usuario.username);

  const salir = async () => {
    setSaliendo(true);
    await cerrarSesion();
  };

  const menu = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={escritorio ? styles.menuEscritorio : undefined}
      contentContainerStyle={[styles.menu, !escritorio && styles.menuMovil]}
      accessibilityRole="menubar"
      aria-label="Menú principal"
    >
      {rutas.map((r) => {
        const activo = r === ruta;
        return (
          <Pressable
            key={r}
            onPress={() => onNavegar(r)}
            accessibilityRole="link"
            accessibilityState={{ selected: activo }}
            aria-current={activo ? 'page' : undefined}
            style={({ pressed }) => [
              styles.item,
              activo && styles.itemActivo,
              !activo && pressed && styles.itemPresionado,
            ]}
          >
            <Ionicons name={iconoDeRuta(r)} size={18} color={activo ? colors.primaryPressed : colors.label} />
            <Text style={[styles.itemTexto, activo && styles.itemTextoActivo]} numberOfLines={1}>
              {tituloDeRuta(r)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const avatar = (
    <Pressable
      onPress={() => setMenuAbierto((a) => !a)}
      accessibilityRole="button"
      accessibilityLabel={`Cuenta de ${usuario.username}`}
      aria-haspopup="menu"
      aria-expanded={menuAbierto}
      style={({ pressed }) => [styles.cuenta, (pressed || menuAbierto) && styles.cuentaActiva]}
    >
      <Avatar iniciales={iniciales} />
      <Ionicons name={menuAbierto ? 'chevron-up' : 'chevron-down'} size={16} color={colors.icon} />
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <View style={styles.encabezado} onLayout={(e) => setAltoEncabezado(e.nativeEvent.layout.height)}>
        {escritorio ? (
          <View style={styles.filaEscritorio}>
            <Text style={styles.marca}>SIPINNA</Text>
            {menu}
            {avatar}
          </View>
        ) : (
          <>
            <View style={styles.filaMovil}>
              <Text style={styles.marca}>SIPINNA</Text>
              {avatar}
            </View>
            {menu}
          </>
        )}
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.contenido}>
        {children}
      </ScrollView>

      <Modal transparent visible={menuAbierto} animationType="none" onRequestClose={() => setMenuAbierto(false)}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setMenuAbierto(false)}
          accessibilityLabel="Cerrar menú de la cuenta"
        />
        <View style={[styles.desplegable, { top: altoEncabezado - 4 }]} accessibilityRole="menu">
          <View style={styles.perfil}>
            <Avatar iniciales={iniciales} grande />
            <View style={styles.flex}>
              <Text style={styles.perfilNombre} numberOfLines={1}>
                {usuario.username}
              </Text>
              <Text style={styles.perfilDato}>{rol}</Text>
              {usuario.secretaria ? (
                <Text style={styles.perfilDato} numberOfLines={2}>
                  {usuario.secretaria}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.separador} />
          <Pressable
            onPress={salir}
            disabled={saliendo}
            accessibilityRole="menuitem"
            style={({ pressed }) => [styles.opcion, pressed && styles.itemPresionado]}
          >
            {saliendo ? (
              <ActivityIndicator size="small" color={colors.error} />
            ) : (
              <Ionicons name="log-out-outline" size={20} color={colors.error} />
            )}
            <Text style={styles.opcionSalir}>{saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

function Avatar({ iniciales, grande }: { iniciales: string; grande?: boolean }) {
  return (
    <View style={[styles.avatar, grande && styles.avatarGrande]} aria-hidden>
      {iniciales ? (
        <Text style={[styles.avatarTexto, grande && styles.avatarTextoGrande]} numberOfLines={1} allowFontScaling={false}>
          {iniciales}
        </Text>
      ) : (
        <Ionicons name="person" size={grande ? 22 : 20} color={colors.primaryPressed} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: colors.background },
  encabezado: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#E4E4EA',
  },
  filaEscritorio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  filaMovil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingHorizontal: 16,
  },
  marca: { fontSize: 22, fontWeight: '700', letterSpacing: 0.5, color: colors.text },
  menuEscritorio: { flex: 1 },
  menu: { gap: 4, alignItems: 'center' },
  menuMovil: { paddingHorizontal: 12, paddingVertical: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  itemActivo: { backgroundColor: '#FCE4EC' },
  itemPresionado: { backgroundColor: '#F3F3F6' },
  itemTexto: { fontSize: 14, color: colors.label },
  itemTextoActivo: { color: colors.primaryPressed, fontWeight: '600' },
  cuenta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 4,
    paddingRight: 8,
    borderRadius: 24,
  },
  cuentaActiva: { backgroundColor: '#F3F3F6' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FCE4EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGrande: { width: 44, height: 44, borderRadius: 22 },
  avatarTexto: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
    includeFontPadding: false,
    color: colors.primaryPressed,
  },
  avatarTextoGrande: { fontSize: 16, lineHeight: 20 },
  desplegable: {
    position: 'absolute',
    right: 16,
    width: 280,
    maxWidth: '92%',
    padding: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    boxShadow: '0 8px 24px rgba(22, 22, 29, 0.14)',
  },
  perfil: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 },
  perfilNombre: { fontSize: 15, fontWeight: '600', color: colors.text },
  perfilDato: { fontSize: 13, color: colors.textMuted },
  separador: { height: 1, backgroundColor: '#E4E4EA', marginVertical: 6 },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  opcionSalir: { fontSize: 15, fontWeight: '600', color: colors.error },
  contenido: { padding: 32, gap: 28, width: '100%', maxWidth: 1200, alignSelf: 'center' },
});
