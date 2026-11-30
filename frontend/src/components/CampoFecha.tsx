import { ComponentProps, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dmyAIso, isoADmy } from '../api/proespinna';
import { aIso, DIAS, hoyIso, Mes, MESES, mesDe, moverMes, semanas } from '../fechas';
import { colors, radius } from '../theme';
import { Boton, Campo, Dialogo } from './form';

/** Fecha DD/MM/AAAA: se puede escribir o elegir en el calendario. */
export default function CampoFecha({
  etiqueta,
  valor,
  onCambiar,
  minima,
  mesInicial,
  error,
  ayuda,
  deshabilitado,
}: {
  etiqueta: string;
  valor: string;
  onCambiar: (dmy: string) => void;
  /** No deja elegir días antes de esta fecha (AAAA-MM-DD). */
  minima?: string | null;
  /** Mes en que abre si el campo está vacío (AAAA-MM-DD). */
  mesInicial?: string | null;
  error?: string;
  ayuda?: string;
  deshabilitado?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [mes, setMes] = useState<Mes>(() => mesDe(hoyIso()));
  const nombre = etiqueta.replace(' *', '');
  const elegida = dmyAIso(valor);
  const hoy = hoyIso();

  const abrir = () => {
    setMes(mesDe(elegida ?? minima ?? mesInicial ?? hoy));
    setAbierto(true);
  };
  const elegir = (iso: string) => {
    onCambiar(isoADmy(iso));
    setAbierto(false);
  };

  return (
    <View>
      <Campo
        etiqueta={etiqueta}
        placeholder="DD/MM/AAAA"
        value={valor}
        onChangeText={onCambiar}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        deshabilitado={deshabilitado}
        error={error}
        ayuda={ayuda}
        style={styles.input}
      />
      {deshabilitado ? null : (
        <Pressable
          onPress={abrir}
          accessibilityRole="button"
          accessibilityLabel={`Abrir calendario: ${nombre}`}
          style={({ pressed }) => [styles.icono, pressed && styles.presionado]}
        >
          <Ionicons name="calendar-outline" size={22} color={colors.primary} />
        </Pressable>
      )}

      <Dialogo
        visible={abierto}
        titulo={nombre}
        ancho={400}
        onCerrar={() => setAbierto(false)}
        pie={
          <>
            <Boton variante="secundario" texto="Cancelar" onPress={() => setAbierto(false)} />
            <Boton variante="secundario" texto="Hoy" deshabilitado={!!minima && hoy < minima} onPress={() => elegir(hoy)} />
          </>
        }
      >
        <View style={styles.cabecera}>
          <Flecha icono="play-back" nombre="Año anterior" onPress={() => setMes(moverMes(mes, -12))} />
          <Flecha icono="chevron-back" nombre="Mes anterior" onPress={() => setMes(moverMes(mes, -1))} />
          <Text style={styles.mes} accessibilityLiveRegion="polite">
            {MESES[mes.mes]} {mes.anio}
          </Text>
          <Flecha icono="chevron-forward" nombre="Mes siguiente" onPress={() => setMes(moverMes(mes, 1))} />
          <Flecha icono="play-forward" nombre="Año siguiente" onPress={() => setMes(moverMes(mes, 12))} />
        </View>
        <View>
          <View style={styles.semana}>
            {DIAS.map((d) => (
              <Text key={d} style={styles.diaSemana}>
                {d}
              </Text>
            ))}
          </View>
          {semanas(mes).map((s, i) => (
            <View key={i} style={styles.semana}>
              {s.map((d, j) => {
                if (d === null) return <View key={j} style={styles.celda} />;
                const iso = aIso(mes.anio, mes.mes, d);
                const bloqueado = !!minima && iso < minima;
                const activo = iso === elegida;
                return (
                  <Pressable
                    key={j}
                    onPress={() => elegir(iso)}
                    disabled={bloqueado}
                    accessibilityRole="button"
                    accessibilityLabel={`${d} de ${MESES[mes.mes]} de ${mes.anio}${iso === hoy ? ', hoy' : ''}`}
                    accessibilityState={{ selected: activo, disabled: bloqueado }}
                    style={[styles.celda, iso === hoy && styles.hoy, activo && styles.activo]}
                  >
                    <Text style={[styles.dia, bloqueado && styles.diaBloqueado, activo && styles.diaActivo]}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </Dialogo>
    </View>
  );
}

function Flecha({
  icono,
  nombre,
  onPress,
}: {
  icono: ComponentProps<typeof Ionicons>['name'];
  nombre: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={nombre}
      style={({ pressed }) => [styles.flecha, pressed && styles.presionado]}
    >
      <Ionicons name={icono} size={18} color={colors.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: { paddingRight: 52 },
  // El input empieza debajo de la etiqueta.
  icono: {
    position: 'absolute',
    right: 2,
    top: 25,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  presionado: { backgroundColor: '#F3F3F6' },
  cabecera: { flexDirection: 'row', alignItems: 'center' },
  flecha: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  mes: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
  semana: { flexDirection: 'row' },
  diaSemana: { flex: 1, paddingVertical: 8, textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.textMuted },
  celda: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  hoy: { borderColor: colors.primary },
  activo: { backgroundColor: colors.primary },
  dia: { fontSize: 15, color: colors.text },
  diaBloqueado: { color: '#B8B8C4', textDecorationLine: 'line-through' },
  diaActivo: { color: colors.onPrimary, fontWeight: '700' },
});
