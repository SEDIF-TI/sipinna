import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatearFecha } from '../../api/admin';
import { ApiError } from '../../api/client';
import { DetalleSeguimiento, ESTATUS, sePuedeRevisar, seguimientoApi } from '../../api/proespinna';
import { useSesion } from '../../auth/AuthContext';
import DetalleRegistro, { Historial } from '../../components/DetalleRegistro';
import { Aviso, Boton, Campo, Dialogo } from '../../components/form';
import { colors } from '../../theme';
import { textoEstatusRevisor } from './SeguimientoBandejaScreen';

type Props = { id: number; onVolver: (mensaje?: string) => void };

export default function SeguimientoDetalleScreen({ id, onVolver }: Props) {
  const { token } = useSesion();
  const [detalle, setDetalle] = useState<DetalleSeguimiento | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<'aprobar' | 'observar' | null>(null);

  useEffect(() => {
    let cancelado = false;
    seguimientoApi
      .detalle(token, id)
      .then((d) => !cancelado && setDetalle(d))
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudo abrir el registro.'));
    return () => {
      cancelado = true;
    };
  }, [id, token]);

  if (error && !detalle) {
    return (
      <View style={styles.gap}>
        <Aviso tono="error" texto={error} />
        <Boton variante="secundario" texto="Volver a la bandeja" onPress={() => onVolver()} />
      </View>
    );
  }
  if (!detalle) return <ActivityIndicator style={styles.cargando} color={colors.primary} />;

  const r = detalle.registro;
  const estatus = ESTATUS[r.estatus];
  const revisable = sePuedeRevisar(r.estatus);

  return (
    <View style={styles.gap}>
      <View style={styles.encabezado}>
        <View style={styles.encabezadoTextos}>
          <Pressable onPress={() => onVolver()} accessibilityRole="link" style={styles.migas}>
            <Ionicons name="chevron-back" size={16} color={colors.link} />
            <Text style={styles.link}>Bandeja de seguimiento</Text>
          </Pressable>
          <Text style={styles.titulo} accessibilityRole="header">
            {r.nombreActividad}
          </Text>
          <Text style={styles.subtitulo}>
            {r.secretaria.nombre} · capturó {r.creadoPor} · enviado {formatearFecha(r.fechaEnvio)}
          </Text>
        </View>
        <View style={[styles.pastilla, { backgroundColor: estatus.fondo }]}>
          <Text style={[styles.pastillaTexto, { color: estatus.color }]}>{textoEstatusRevisor(r.estatus)}</Text>
        </View>
      </View>

      <View style={styles.columnas}>
        <View style={styles.principal}>
          <DetalleRegistro registro={r} />
        </View>

        <View style={styles.lateral}>
          <View style={styles.tarjeta}>
            <Text style={styles.tarjetaTitulo} accessibilityRole="header">
              Decisión
            </Text>
            {revisable ? (
              <>
                <Text style={styles.texto}>
                  Si todo está correcto, apruébalo. Si falta algo, regrésalo a la secretaría explicando qué debe corregir.
                </Text>
                <Boton texto="Aprobar" icono="checkmark-circle-outline" onPress={() => setDecision('aprobar')} />
                <Boton
                  variante="peligro"
                  texto="Regresar con observaciones"
                  icono="arrow-undo-outline"
                  onPress={() => setDecision('observar')}
                />
              </>
            ) : r.estatus === 'OBSERVADO' ? (
              <Aviso tono="error" texto="Se regresó a la secretaría. Volverá a esta bandeja cuando lo corrijan y lo reenvíen." />
            ) : r.estatus === 'APROBADO' ? (
              <Aviso tono="exito" texto="Este registro ya está aprobado." />
            ) : (
              <Aviso texto="Este registro aún no se envía a revisión." />
            )}
            {error ? <Aviso tono="error" texto={error} /> : null}
          </View>

          <View style={styles.tarjeta}>
            <Text style={styles.tarjetaTitulo} accessibilityRole="header">
              Historial
            </Text>
            <Historial items={detalle.historial} />
          </View>
        </View>
      </View>

      {decision ? (
        <DialogoDecision
          tipo={decision}
          nombre={r.nombreActividad}
          onCerrar={() => setDecision(null)}
          onConfirmar={async (comentario) => {
            const d =
              decision === 'aprobar'
                ? await seguimientoApi.aprobar(token, r.id, comentario || null)
                : await seguimientoApi.observar(token, r.id, comentario);
            setDetalle(d);
            setDecision(null);
            onVolver(
              decision === 'aprobar'
                ? `Se aprobó «${r.nombreActividad}».`
                : `Se regresó «${r.nombreActividad}» a ${r.secretaria.nombre} con observaciones.`,
            );
          }}
        />
      ) : null}
    </View>
  );
}

function DialogoDecision({
  tipo,
  nombre,
  onCerrar,
  onConfirmar,
}: {
  tipo: 'aprobar' | 'observar';
  nombre: string;
  onCerrar: () => void;
  onConfirmar: (comentario: string) => Promise<void>;
}) {
  const [comentario, setComentario] = useState('');
  const [errorCampo, setErrorCampo] = useState<string | undefined>();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const observar = tipo === 'observar';

  const confirmar = async () => {
    if (observar && !comentario.trim()) {
      setErrorCampo('Escribe qué debe corregir la secretaría.');
      return;
    }
    setErrorCampo(undefined);
    setErrorGeneral(null);
    setEnviando(true);
    try {
      await onConfirmar(comentario.trim());
    } catch (e) {
      if (e instanceof ApiError && e.detalles?.comentario) setErrorCampo(e.detalles.comentario);
      else setErrorGeneral(e instanceof Error ? e.message : 'No se pudo guardar la decisión.');
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      visible
      titulo={observar ? 'Regresar con observaciones' : '¿Aprobar este registro?'}
      ancho={520}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" texto="Cancelar" onPress={onCerrar} />
          {observar ? (
            <Boton variante="peligro" texto="Regresar a la secretaría" cargando={enviando} onPress={confirmar} />
          ) : (
            <Boton texto="Aprobar" cargando={enviando} onPress={confirmar} />
          )}
        </>
      }
    >
      <Text style={styles.texto}>
        {observar
          ? `«${nombre}» regresará a la secretaría para que lo corrija. Verán tu comentario al abrirlo.`
          : `«${nombre}» quedará aprobado y la secretaría ya no podrá modificarlo.`}
      </Text>
      <Campo
        etiqueta={observar ? 'Qué debe corregir *' : 'Comentario (opcional)'}
        placeholder={observar ? 'ej. Falta desglosar la población por municipio.' : 'Opcional: una nota para el historial.'}
        value={comentario}
        onChangeText={setComentario}
        multiline
        maxLength={2000}
        error={errorCampo}
        ayuda={`${comentario.length} / 2000`}
        style={styles.area}
      />
      {errorGeneral ? <Aviso tono="error" texto={errorGeneral} /> : null}
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 20 },
  cargando: { paddingVertical: 48 },
  encabezado: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  encabezadoTextos: { gap: 6, flexShrink: 1 },
  migas: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32, alignSelf: 'flex-start' },
  link: { color: colors.link, fontSize: 14 },
  titulo: { fontSize: 24, fontWeight: '700', color: colors.text },
  subtitulo: { fontSize: 14, color: colors.textMuted },
  pastilla: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  pastillaTexto: { fontSize: 13, fontWeight: '600' },
  columnas: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' },
  principal: { flexGrow: 2, flexShrink: 1, flexBasis: 520, minWidth: 0 },
  lateral: { flexGrow: 1, flexShrink: 1, flexBasis: 300, gap: 16 },
  tarjeta: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: 12,
    padding: 20,
    gap: 12,
  },
  tarjetaTitulo: { fontSize: 16, fontWeight: '700', color: colors.text },
  texto: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  area: { height: 120, paddingTop: 12, textAlignVertical: 'top' },
});
