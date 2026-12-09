import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatearFecha } from '../../api/admin';
import { todasLasPaginas } from '../../api/pagina';
import { DetalleSeguimiento, ESTATUS, Estatus, nombreMes, proespinnaApi, Registro, seguimientoApi } from '../../api/proespinna';
import { useSesion } from '../../auth/AuthContext';
import DetalleRegistro, { Historial } from '../../components/DetalleRegistro';
import { Aviso, Boton, Campo } from '../../components/form';
import Selector from '../../components/Selector';
import Tabla, { Celda, Columna } from '../../components/Tabla';
import { Encabezado, EstadoVacio, Seccion } from '../../components/ui';
import { filtrar, FiltrosConsulta, opciones, opcionesDe, SIN_FILTROS } from '../../reportes/calculos';
import { colors } from '../../theme';

// Módulo "consulta" (permiso CONSULTAR), solo lectura. Quien da seguimiento ve lo
// enviado por todas las secretarías; el capturista, los registros de la suya.
export default function ConsultaScreen() {
  const { token, usuario, modulos } = useSesion();
  const veTodo = modulos.includes('seguimiento');
  const puedeVer = veTodo || !!usuario.secretaria;
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<FiltrosConsulta>(SIN_FILTROS);
  const [abierto, setAbierto] = useState<number | null>(null);

  useEffect(() => {
    if (!puedeVer) return;
    let cancelado = false;
    todasLasPaginas((page, size) =>
      veTodo ? seguimientoApi.bandeja(token, { page, size }) : proespinnaApi.misRegistros(token, { page, size }),
    )
      .then((r) => !cancelado && setRegistros(r))
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudo cargar la consulta.'));
    return () => {
      cancelado = true;
    };
  }, [puedeVer, veTodo, token]);

  const listas = useMemo(() => {
    const r = registros ?? [];
    return {
      secretaria: opciones(r, opcionesDe.secretaria),
      periodo: opciones(r, opcionesDe.periodo),
      objetivo: opciones(r, opcionesDe.objetivo),
      estrategia: opciones(r, opcionesDe.estrategia),
      municipio: opciones(r, opcionesDe.municipio),
      estatus: opciones(r, (x) => [{ valor: x.estatus, texto: ESTATUS[x.estatus as Estatus].texto }]),
    };
  }, [registros]);

  if (abierto !== null) return <Detalle id={abierto} veTodo={veTodo} onVolver={() => setAbierto(null)} />;

  const visibles = filtrar(registros ?? [], filtros);
  const cambiar = (c: keyof FiltrosConsulta) => (v: string) => setFiltros((f) => ({ ...f, [c]: v }));
  const hayFiltros = Object.values(filtros).some((v) => v.trim());

  const columnas: Columna<Registro>[] = [
    {
      titulo: 'Programa o actividad',
      peso: 4,
      render: (r) => (
        <View style={styles.dosLineas}>
          <Celda fuerte>{r.nombreActividad}</Celda>
          <Celda tenue>{r.secretaria.nombre}</Celda>
        </View>
      ),
    },
    { titulo: 'Estrategia', peso: 1.3, render: (r) => <Celda>{r.estrategia.clave}</Celda> },
    {
      titulo: 'Periodo',
      peso: 2,
      render: (r) => (
        <View style={styles.dosLineas}>
          <Celda>{r.periodo.etiqueta}</Celda>
          {r.mesReportado ? <Celda tenue>{nombreMes(r.mesReportado)}</Celda> : null}
        </View>
      ),
    },
    {
      titulo: 'Cobertura',
      peso: 1.8,
      render: (r) => (
        <Celda>{r.cobertura === 'ESTATAL' ? 'Estatal' : r.municipios.map((m) => m.nombre).join(', ')}</Celda>
      ),
    },
    { titulo: 'NNA', peso: 0.9, alinear: 'derecha', render: (r) => <Celda>{r.totalNna.toLocaleString('es-MX')}</Celda> },
    { titulo: 'Estatus', peso: 1.5, render: (r) => <PastillaEstatus estatus={r.estatus} /> },
    {
      titulo: 'Acción',
      peso: 1.1,
      alinear: 'derecha',
      render: (r) => <Boton compacto variante="secundario" texto="Ver" onPress={() => setAbierto(r.id)} />,
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Consulta de información"
        subtitulo={
          veTodo ? 'Registros enviados por todas las secretarías.' : `Registros de ${usuario.secretaria ?? 'tu secretaría'}.`
        }
      />
      {!puedeVer ? <Aviso texto="Tu cuenta no tiene una secretaría asignada, por eso no hay registros que consultar." /> : null}
      {error ? <Aviso tono="error" texto={error} /> : null}
      {puedeVer && !registros && !error ? <ActivityIndicator style={styles.cargando} color={colors.primary} /> : null}

      {registros ? (
        <>
          <Campo
            etiqueta="Buscar"
            placeholder="Nombre, acción, descripción, dependencias asociadas o quién capturó"
            value={filtros.texto}
            onChangeText={cambiar('texto')}
          />
          <View style={styles.filtros}>
            {veTodo ? (
              <Selector etiqueta="Secretaría" todos="Todas" opciones={listas.secretaria} valor={filtros.secretaria} onCambiar={cambiar('secretaria')} />
            ) : null}
            <Selector etiqueta="Periodo" todos="Todos" opciones={listas.periodo} valor={filtros.periodo} onCambiar={cambiar('periodo')} />
            <Selector etiqueta="Objetivo" todos="Todos" opciones={listas.objetivo} valor={filtros.objetivo} onCambiar={cambiar('objetivo')} />
            <Selector etiqueta="Estrategia" todos="Todas" opciones={listas.estrategia} valor={filtros.estrategia} onCambiar={cambiar('estrategia')} />
            <Selector etiqueta="Municipio" todos="Todos" opciones={listas.municipio} valor={filtros.municipio} onCambiar={cambiar('municipio')} />
            <Selector etiqueta="Estatus" todos="Todos" opciones={listas.estatus} valor={filtros.estatus} onCambiar={cambiar('estatus')} />
          </View>
          <View style={styles.resumen}>
            <Text style={styles.conteo} accessibilityLiveRegion="polite">
              {visibles.length} de {registros.length} {registros.length === 1 ? 'registro' : 'registros'}
            </Text>
            {hayFiltros ? (
              <Boton compacto variante="secundario" texto="Limpiar filtros" onPress={() => setFiltros(SIN_FILTROS)} />
            ) : null}
          </View>
          <Tabla
            columnas={columnas}
            filas={visibles}
            clave={(r) => r.id}
            anchoMinimo={960}
            vacio={
              <EstadoVacio
                icono="search-outline"
                titulo={registros.length ? 'Sin resultados' : 'Todavía no hay registros'}
                texto={registros.length ? 'Ningún registro coincide con la búsqueda.' : 'Aquí aparecerán cuando se capturen.'}
              />
            }
          />
          {filtros.municipio ? (
            <Text style={styles.nota}>Incluye las acciones de cobertura estatal, porque también alcanzan a ese municipio.</Text>
          ) : null}
          {veTodo ? <Text style={styles.nota}>Los borradores no aparecen hasta que la secretaría los envía.</Text> : null}
        </>
      ) : null}
    </>
  );
}

function Detalle({ id, veTodo, onVolver }: { id: number; veTodo: boolean; onVolver: () => void }) {
  const { token } = useSesion();
  const [detalle, setDetalle] = useState<DetalleSeguimiento | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    const pedir = veTodo
      ? seguimientoApi.detalle(token, id)
      : Promise.all([proespinnaApi.obtener(token, id), proespinnaApi.historial(token, id)]).then(
          ([registro, historial]) => ({ registro, historial }),
        );
    pedir
      .then((d) => !cancelado && setDetalle(d))
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudo abrir el registro.'));
    return () => {
      cancelado = true;
    };
  }, [id, veTodo, token]);

  return (
    <>
      <Pressable onPress={onVolver} accessibilityRole="link" style={styles.migas}>
        <Ionicons name="chevron-back" size={16} color={colors.link} />
        <Text style={styles.link}>Volver a la consulta</Text>
      </Pressable>
      {error ? <Aviso tono="error" texto={error} /> : null}
      {!detalle && !error ? <ActivityIndicator style={styles.cargando} color={colors.primary} /> : null}
      {detalle ? (
        <>
          <Encabezado
            titulo={detalle.registro.nombreActividad}
            subtitulo={`${detalle.registro.secretaria.nombre} · capturó ${detalle.registro.creadoPor}${
              detalle.registro.fechaEnvio ? ` · enviado ${formatearFecha(detalle.registro.fechaEnvio)}` : ''
            }`}
            accion={<PastillaEstatus estatus={detalle.registro.estatus} />}
          />
          <DetalleRegistro registro={detalle.registro} />
          <Seccion titulo="Historial">
            <View style={styles.historial}>
              <Historial items={detalle.historial} />
            </View>
          </Seccion>
        </>
      ) : null}
    </>
  );
}

function PastillaEstatus({ estatus }: { estatus: Estatus }) {
  const e = ESTATUS[estatus];
  return (
    <View style={[styles.pastilla, { backgroundColor: e.fondo }]}>
      <Text style={[styles.pastillaTexto, { color: e.color }]}>{e.texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cargando: { paddingVertical: 48 },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  resumen: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 36 },
  conteo: { fontSize: 15, fontWeight: '600', color: colors.text },
  dosLineas: { gap: 2 },
  nota: { fontSize: 13, color: colors.textMuted },
  pastilla: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  pastillaTexto: { fontSize: 12, fontWeight: '600' },
  migas: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' },
  link: { color: colors.link, fontSize: 14 },
  historial: { padding: 20 },
});
