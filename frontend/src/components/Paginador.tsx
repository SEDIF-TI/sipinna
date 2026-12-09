import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { InfoPagina } from '../api/pagina';
import { colors } from '../theme';
import { Boton } from './form';

const numero = (n: number) => n.toLocaleString('es-MX');

/** "11–20 de 57" con botones Anterior / Siguiente. */
export default function Paginador({
  info,
  onIr,
  cargando,
  nombre = ['registro', 'registros'],
}: {
  info: InfoPagina | null;
  onIr: (pagina: number) => void;
  cargando?: boolean;
  /** Singular y plural de lo que se lista. */
  nombre?: [string, string];
}) {
  if (!info || info.totalElements === 0) return null;
  const desde = info.number * info.size + 1;
  const hasta = Math.min(desde + info.size - 1, info.totalElements);
  const primera = info.number === 0;
  const ultima = info.number >= info.totalPages - 1;

  return (
    <View style={styles.barra}>
      <View style={styles.resumen}>
        <Text style={styles.texto} accessibilityLiveRegion="polite">
          {info.totalElements === 1
            ? `1 ${nombre[0]}`
            : `${numero(desde)}–${numero(hasta)} de ${numero(info.totalElements)} ${nombre[1]}`}
        </Text>
        {cargando ? <ActivityIndicator size="small" color={colors.primary} /> : null}
      </View>
      {info.totalPages > 1 ? (
        <View style={styles.botones}>
          <Boton
            compacto
            variante="secundario"
            icono="chevron-back"
            texto="Anterior"
            deshabilitado={primera || cargando}
            onPress={() => onIr(info.number - 1)}
          />
          <Text style={styles.pagina}>
            Página {info.number + 1} de {info.totalPages}
          </Text>
          <Boton
            compacto
            variante="secundario"
            texto="Siguiente"
            deshabilitado={ultima || cargando}
            onPress={() => onIr(info.number + 1)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  texto: { fontSize: 14, color: colors.textMuted },
  botones: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pagina: { fontSize: 14, color: colors.label },
});
