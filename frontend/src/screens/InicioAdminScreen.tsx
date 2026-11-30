import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatearFecha } from '../api/admin';
import { Registro, ResumenSeguimiento, seguimientoApi } from '../api/proespinna';
import { useSesion } from '../auth/AuthContext';
import { Aviso } from '../components/form';
import { BotonPrincipal, Encabezado, EstadoVacio, Indicador, Indicadores, Seccion } from '../components/ui';
import type { RutaPrivada } from '../navigation/rutas';
import type { SeguimientoInicial } from './seguimiento/SeguimientoScreen';
import { colors } from '../theme';

type Props = {
  onNavegar: (ruta: RutaPrivada) => void;
  onAbrirSeguimiento: (inicial: SeguimientoInicial) => void;
};

export default function InicioAdminScreen({ onNavegar, onAbrirSeguimiento }: Props) {
  const { usuario, modulos, token } = useSesion();
  const puedeRevisar = modulos.includes('seguimiento');
  const [resumen, setResumen] = useState<ResumenSeguimiento | null>(null);
  const [porRevisar, setPorRevisar] = useState<Registro[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!puedeRevisar) return;
    let cancelado = false;
    Promise.all([seguimientoApi.resumen(token), seguimientoApi.bandeja(token)])
      .then(([s, b]) => {
        if (cancelado) return;
        setResumen(s);
        setPorRevisar(b.filter((r) => r.estatus === 'ENVIADO' || r.estatus === 'EN_REVISION'));
      })
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudo cargar el resumen.'));
    return () => {
      cancelado = true;
    };
  }, [puedeRevisar, token]);

  // ¿Alguna secretaría ha enviado algo alguna vez? (total incluye los borradores)
  const nadaEnviado = !resumen || resumen.total - resumen.borradores === 0;

  return (
    <>
      <Encabezado
        titulo={`Hola, ${usuario.username}`}
        subtitulo="Esto es lo que enviaron las secretarías."
        accion={
          puedeRevisar ? (
            <BotonPrincipal texto="Ir a seguimiento" icono="checkbox-outline" onPress={() => onNavegar('seguimiento')} />
          ) : null
        }
      />
      {error ? <Aviso tono="error" texto={error} /> : null}

      <Indicadores>
        <Indicador titulo="Por revisar" valor={resumen?.porRevisar} color="#1D4ED8" />
        <Indicador titulo="Con observaciones" valor={resumen?.observados} color="#B3261E" />
        <Indicador titulo="Aprobados" valor={resumen?.aprobados} color="#1E7B34" />
        <Indicador titulo="Borradores en captura" valor={resumen?.borradores} />
      </Indicadores>

      <Seccion titulo={`Formularios por revisar${porRevisar ? ` (${porRevisar.length})` : ''}`}>
        {puedeRevisar && !porRevisar && !error ? (
          <ActivityIndicator style={styles.cargando} color={colors.primary} />
        ) : porRevisar && porRevisar.length > 0 ? (
          <View>
            {porRevisar.slice(0, 5).map((r, i) => (
              <Pressable
                key={r.id}
                onPress={() => onAbrirSeguimiento({ tipo: 'abrir', id: r.id })}
                accessibilityRole="button"
                accessibilityLabel={`Revisar ${r.nombreActividad} de ${r.secretaria.nombre}`}
                style={({ pressed }) => [styles.fila, i > 0 && styles.filaBorde, pressed && styles.filaPresionada]}
              >
                <View style={styles.filaTextos}>
                  <Text style={styles.filaTitulo} numberOfLines={1}>
                    {r.nombreActividad}
                  </Text>
                  <Text style={styles.filaSub}>
                    {r.secretaria.nombre} · {r.periodo.etiqueta} · {r.totalNna} NNA · enviado {formatearFecha(r.fechaEnvio)}
                  </Text>
                </View>
                <Text style={styles.revisar}>Revisar</Text>
              </Pressable>
            ))}
            {porRevisar.length > 5 ? (
              <Pressable onPress={() => onNavegar('seguimiento')} accessibilityRole="link" style={styles.verTodo}>
                <Text style={styles.revisar}>Ver los {porRevisar.length} en Seguimiento</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <EstadoVacio
            icono="checkmark-done-outline"
            titulo="No hay nada por revisar"
            texto={
              nadaEnviado
                ?'Cuando las secretarías envíen sus capturas, aparecerán aquí para que las revises.'
                : 'Ya revisaste todo lo que enviaron las secretarías.'
            }
          />
        )}
      </Seccion>
    </>
  );
}

const styles = StyleSheet.create({
  cargando: { paddingVertical: 48 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 20 },
  filaBorde: { borderTopWidth: 1, borderTopColor: '#EEEEF2' },
  filaPresionada: { backgroundColor: '#F7F7F9' },
  filaTextos: { flex: 1, gap: 2 },
  filaTitulo: { fontSize: 15, fontWeight: '600', color: colors.text },
  filaSub: { fontSize: 13, color: colors.textMuted },
  revisar: { fontSize: 14, fontWeight: '600', color: colors.link },
  verTodo: { paddingVertical: 14, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: '#EEEEF2' },
});
