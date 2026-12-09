import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatearFecha } from '../api/admin';
import { Beneficiarios, EDADES, ESTATUS, Estatus, FILAS_BENEFICIARIOS, HistorialItem, isoADmy, nombreMes, Registro } from '../api/proespinna';
import { colors } from '../theme';

/** Registro PROESPINNA en solo lectura (lo usa el revisor). */
export default function DetalleRegistro({ registro: r }: { registro: Registro }) {
  return (
    <View style={styles.gap}>
      <Bloque titulo="1. Periodo">
        <Dato etiqueta="Periodo">
          {r.periodo.etiqueta}
          {r.mesReportado ? ` · mes reportado: ${nombreMes(r.mesReportado)}` : ''}
        </Dato>
      </Bloque>

      <Bloque titulo="2. Objetivo, estrategia y acción puntual">
        {r.objetivo ? (
          <Dato etiqueta="Objetivo prioritario">
            {r.objetivo.clave}. {r.objetivo.nombre}
          </Dato>
        ) : null}
        <Dato etiqueta="Estrategia">
          <Text style={styles.negrita}>{r.estrategia.clave} </Text>
          {r.estrategia.nombre}
        </Dato>
        <Dato etiqueta="Acción puntual">{r.accionPuntual}</Dato>
      </Bloque>

      <Bloque titulo="3. Acción realizada">
        <Dato etiqueta="Programa o actividad">{r.nombreActividad}</Dato>
        <Dato etiqueta="Descripción">{r.descripcion}</Dato>
        <Dato etiqueta="Número de actividades">{(r.numeroActividades ?? 1).toLocaleString('es-MX')}</Dato>
      </Bloque>

      <Bloque titulo="4. Dependencias asociadas">
        {r.asociadas?.length ? (
          <Dato etiqueta="Del catálogo">{r.asociadas.map((a) => a.nombre).join('; ')}</Dato>
        ) : null}
        {r.otrasAsociadas ? <Dato etiqueta="Otros">{r.otrasAsociadas}</Dato> : null}
        {!r.asociadas?.length && !r.otrasAsociadas ? (
          <Text style={styles.valor}>{r.dependenciaAsociada ?? 'No aplica'}</Text>
        ) : null}
      </Bloque>

      <Bloque titulo="5. Cobertura y fechas">
        <Dato etiqueta="Cobertura">
          {r.cobertura === 'ESTATAL'
            ? 'Estatal (todo el estado de Puebla)'
            : `Municipal: ${r.municipios.map((m) => m.nombre).join(', ')}`}
        </Dato>
        <Dato etiqueta="Fechas">
          Del {isoADmy(r.fechaInicio)} al {isoADmy(r.fechaConclusion)}
        </Dato>
      </Bloque>

      <Bloque titulo="6. Población beneficiada">
        <TablaPoblacion valores={r.beneficiarios} total={r.totalNna} />
      </Bloque>

      {r.comentarios ? (
        <Bloque titulo="7. Comentarios de la secretaría">
          <Text style={styles.valor}>{r.comentarios}</Text>
        </Bloque>
      ) : null}
    </View>
  );
}

/** NNA por sexo y edad, en solo lectura. */
export function TablaPoblacion({ valores, total }: { valores: Beneficiarios; total: number }) {
  return (
    <View>
      <View style={styles.fila}>
        <Text style={[styles.th, styles.colSexo]}>Sexo</Text>
        {EDADES.map((e) => (
          <Text key={e} style={[styles.th, styles.colNum]}>
            {e.replace(' a ', '–')}
          </Text>
        ))}
        <Text style={[styles.th, styles.colNum]}>Total</Text>
      </View>
      {FILAS_BENEFICIARIOS.map((f) => (
        <View key={f.titulo} style={[styles.fila, styles.filaBorde]}>
          <Text style={[styles.td, styles.colSexo, styles.negrita]}>{f.titulo}</Text>
          {f.claves.map((c) => (
            <Text key={c} style={[styles.td, styles.colNum]}>
              {valores[c]}
            </Text>
          ))}
          <Text style={[styles.td, styles.colNum, styles.negrita]}>
            {f.claves.reduce((t, c) => t + valores[c], 0)}
          </Text>
        </View>
      ))}
      <View style={[styles.fila, styles.filaTotal]}>
        <Text style={styles.totalEtiqueta}>Total de NNA beneficiados</Text>
        <Text style={styles.total}>{total.toLocaleString('es-MX')}</Text>
      </View>
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={styles.bloque}>
      <Text style={styles.bloqueTitulo} accessibilityRole="header">
        {titulo}
      </Text>
      {children}
    </View>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.valor}>{children}</Text>
    </View>
  );
}

const TEXTO_CAMBIO: Partial<Record<Estatus, string>> = {
  BORRADOR: 'Creó el registro',
  ENVIADO: 'Envió a revisión',
  EN_REVISION: 'Tomó para revisión',
  OBSERVADO: 'Regresó con observaciones',
  APROBADO: 'Aprobó el registro',
};

/** Historial de estatus, del más reciente al más antiguo. */
export function Historial({ items }: { items: HistorialItem[] }) {
  const lista = [...items].sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!lista.length) return <Text style={styles.pasoSub}>Sin movimientos registrados.</Text>;
  return (
    <View accessibilityRole="list">
      {lista.map((h, i) => {
        const reenvio = h.estatusNuevo === 'ENVIADO' && h.estatusAnterior === 'OBSERVADO';
        const e = ESTATUS[h.estatusNuevo];
        return (
          <View key={h.id} style={styles.paso}>
            <View style={styles.linea}>
              <View style={[styles.punto, { backgroundColor: e.color }]} />
              {i < lista.length - 1 ? <View style={styles.conector} /> : null}
            </View>
            <View style={styles.pasoTexto}>
              <Text style={styles.pasoTitulo}>
                {reenvio ? 'Reenvió corregido' : TEXTO_CAMBIO[h.estatusNuevo] ?? e.texto}
              </Text>
              <Text style={styles.pasoSub}>
                {h.usuario} · {formatearFecha(h.fecha)}
              </Text>
              {h.comentario ? (
                <View
                  style={[styles.comentario, h.estatusNuevo === 'OBSERVADO' && styles.comentarioObservado]}
                >
                  <Text style={styles.comentarioTexto}>{h.comentario}</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16 },
  bloque: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: 12,
    padding: 20,
    gap: 14,
  },
  bloqueTitulo: { fontSize: 16, fontWeight: '700', color: colors.text },
  dato: { gap: 2 },
  etiqueta: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.3 },
  valor: { fontSize: 15, lineHeight: 22, color: colors.text },
  negrita: { fontWeight: '700' },
  fila: { flexDirection: 'row', alignItems: 'center' },
  filaBorde: { borderTopWidth: 1, borderTopColor: '#EEEEF2' },
  filaTotal: { justifyContent: 'flex-end', borderTopWidth: 2, borderTopColor: '#E4E4EA', paddingTop: 10, marginTop: 4, gap: 12 },
  th: { paddingVertical: 8, fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' },
  td: { paddingVertical: 10, fontSize: 15, color: colors.text },
  colSexo: { width: 84 },
  colNum: { flex: 1, minWidth: 44, textAlign: 'right' },
  totalEtiqueta: { fontSize: 14, fontWeight: '600', color: colors.label },
  total: { fontSize: 22, fontWeight: '700', color: colors.primary },
  paso: { flexDirection: 'row', gap: 12 },
  linea: { alignItems: 'center', width: 14 },
  punto: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  conector: { flex: 1, width: 2, backgroundColor: '#E4E4EA', marginVertical: 2 },
  pasoTexto: { flex: 1, gap: 2, paddingBottom: 16 },
  pasoTitulo: { fontSize: 14, fontWeight: '600', color: colors.text },
  pasoSub: { fontSize: 13, color: colors.textMuted },
  comentario: { marginTop: 6, padding: 10, borderRadius: 8, backgroundColor: '#F3F3F6' },
  comentarioObservado: { backgroundColor: '#FDE2E1' },
  comentarioTexto: { fontSize: 14, lineHeight: 20, color: colors.text },
});
