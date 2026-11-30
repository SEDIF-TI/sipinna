import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { Boton } from '../components/form';
import { colors, radius } from '../theme';

/** La sesión sigue guardada, pero el servidor no responde. Se reintenta solo. */
export default function SinConexionScreen() {
  const { reintentar, cerrarSesion } = useAuth();
  return (
    <View style={styles.pantalla}>
      <View style={styles.tarjeta}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.icon} />
        <Text style={styles.titulo} accessibilityRole="header">
          No se pudo conectar con el servidor
        </Text>
        <Text style={styles.texto} accessibilityLiveRegion="polite">
          Tu sesión sigue guardada. Entrarás en cuanto el servidor responda; se vuelve a intentar cada pocos segundos.
        </Text>
        <View style={styles.botones}>
          <Boton variante="secundario" texto="Cerrar sesión" onPress={cerrarSesion} />
          <Boton texto="Reintentar" icono="refresh" onPress={reintentar} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: colors.background },
  tarjeta: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    gap: 14,
    padding: 32,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  texto: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  botones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
});
