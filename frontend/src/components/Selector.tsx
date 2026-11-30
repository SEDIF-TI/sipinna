import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { normalizar, Opcion } from '../reportes/calculos';
import { colors, radius } from '../theme';
import { Boton, Campo, Dialogo } from './form';

/** Lista desplegable con buscador, para catálogos largos. '' = todos. */
export default function Selector({
  etiqueta,
  todos,
  opciones,
  valor,
  onCambiar,
  fija,
  deshabilitado,
  tono = 'filtro',
}: {
  etiqueta: string;
  todos: string;
  opciones: Opcion[];
  valor: string;
  onCambiar: (v: string) => void;
  /** Opción al final que siempre se muestra, aunque se busque otra cosa. */
  fija?: Opcion;
  deshabilitado?: boolean;
  /** 'filtro' resalta el botón cuando hay algo elegido; 'campo' no. */
  tono?: 'filtro' | 'campo';
}) {
  const [abierto, setAbierto] = useState(false);
  const [buscar, setBuscar] = useState('');
  const q = normalizar(buscar.trim());
  const visibles = [
    ...[{ valor: '', texto: todos }, ...opciones].filter((o) => !q || normalizar(o.texto).includes(q)),
    ...(fija ? [fija] : []),
  ];
  const actual = [...opciones, ...(fija ? [fija] : [])].find((o) => o.valor === valor)?.texto ?? todos;

  const cerrar = () => {
    setAbierto(false);
    setBuscar('');
  };

  return (
    <View style={[styles.campo, tono === 'filtro' && styles.enFila]}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Pressable
        onPress={() => setAbierto(true)}
        disabled={deshabilitado}
        accessibilityRole="button"
        accessibilityState={{ disabled: deshabilitado }}
        accessibilityLabel={`${etiqueta}: ${actual}. Cambiar`}
        style={[
          styles.boton,
          tono === 'filtro' && !!valor && styles.botonActivo,
          deshabilitado && styles.botonDeshabilitado,
        ]}
      >
        <Text style={styles.texto} numberOfLines={1}>
          {actual}
        </Text>
        {deshabilitado ? null : <Ionicons name="chevron-down" size={18} color={colors.icon} />}
      </Pressable>
      <Dialogo
        visible={abierto}
        titulo={etiqueta}
        ancho={560}
        onCerrar={cerrar}
        pie={<Boton variante="secundario" texto="Cancelar" onPress={cerrar} />}
      >
        {opciones.length > 8 ? (
          <Campo etiqueta="Buscar" placeholder="Escribe para buscar" value={buscar} onChangeText={setBuscar} />
        ) : null}
        <View accessibilityRole="radiogroup" style={styles.lista}>
          {visibles.map((o) => (
            <Pressable
              key={o.valor}
              onPress={() => {
                onCambiar(o.valor);
                cerrar();
              }}
              accessibilityRole="radio"
              accessibilityLabel={o.texto}
              accessibilityState={{ checked: o.valor === valor }}
              style={[styles.opcion, o.valor === valor && styles.opcionActiva]}
            >
              <Text style={styles.texto}>{o.texto}</Text>
            </Pressable>
          ))}
          {visibles.length === 0 ? <Text style={styles.nota}>Sin coincidencias.</Text> : null}
        </View>
      </Dialogo>
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { gap: 6 },
  // Solo en los filtros, que van en fila: en columna flexBasis sería el alto.
  enFila: { flexGrow: 1, flexBasis: 220 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colors.label },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  botonDeshabilitado: { backgroundColor: '#F3F3F6', borderColor: '#E4E4EA' },
  botonActivo: { borderColor: colors.primary, backgroundColor: '#FCE4EC' },
  texto: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.text },
  lista: { gap: 8 },
  opcion: {
    minHeight: 44,
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: radius.control,
  },
  opcionActiva: { borderColor: colors.primary, backgroundColor: '#FCE4EC' },
  nota: { fontSize: 13, color: colors.textMuted },
});
