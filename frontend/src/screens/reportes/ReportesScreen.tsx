import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { BENEFICIARIOS_VACIOS, ESTATUS, Registro, seguimientoApi } from '../../api/proespinna';
import { todasLasPaginas } from '../../api/pagina';
import { useSesion } from '../../auth/AuthContext';
import { TablaPoblacion } from '../../components/DetalleRegistro';
import { Aviso, Boton, Opciones } from '../../components/form';
import Selector from '../../components/Selector';
import Tabla, { Celda, Columna } from '../../components/Tabla';
import { Encabezado, EstadoVacio, Indicador, Indicadores, Seccion } from '../../components/ui';
import { aCsv, agrupar, Alcance, delAlcance, filtrar, Grupo, opciones, opcionesDe, SIN_FILTROS, sumarBeneficiarios } from '../../reportes/calculos';
import { colors } from '../../theme';

const numero = (n: number) => n.toLocaleString('es-MX');

// Módulo "reportes" (permiso VER_REPORTES). El backend aún no tiene endpoints de
// reportes: se calcula aquí con la bandeja, que además pide DAR_SEGUIMIENTO.
export default function ReportesScreen() {
  const { token, modulos } = useSesion();
  const puedeVer = modulos.includes('seguimiento');
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alcance, setAlcance] = useState<Alcance>('aprobados');
  const [periodo, setPeriodo] = useState('');
  const [secretaria, setSecretaria] = useState('');

  useEffect(() => {
    if (!puedeVer) return;
    let cancelado = false;
    todasLasPaginas((page, size) => seguimientoApi.bandeja(token, { page, size }))
      .then((r) => !cancelado && setRegistros(r))
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudieron cargar los reportes.'));
    return () => {
      cancelado = true;
    };
  }, [puedeVer, token]);

  const r = useMemo(() => {
    const filtrados = filtrar(registros ?? [], { ...SIN_FILTROS, periodo, secretaria });
    const incluidos = delAlcance(filtrados, alcance);
    return {
      filtrados,
      incluidos,
      poblacion: sumarBeneficiarios(incluidos, BENEFICIARIOS_VACIOS),
      nna: incluidos.reduce((t, x) => t + x.totalNna, 0),
      actividades: incluidos.reduce((t, x) => t + (x.numeroActividades ?? 1), 0),
      objetivos: agrupar(incluidos, opcionesDe.objetivo),
      secretarias: agrupar(incluidos, opcionesDe.secretaria),
      estrategias: agrupar(incluidos, opcionesDe.estrategia),
      coberturas: agrupar(incluidos, (x) => [
        { valor: x.cobertura, texto: x.cobertura === 'ESTATAL' ? 'Estatal' : 'Municipal' },
      ]),
      municipios: agrupar(incluidos, opcionesDe.municipio).sort(
        (a, b) => b.registros - a.registros || a.texto.localeCompare(b.texto, 'es'),
      ),
      estatus: agrupar(filtrados, (x) => [{ valor: x.estatus, texto: ESTATUS[x.estatus].texto }]),
    };
  }, [registros, periodo, secretaria, alcance]);

  const descargar = () => {
    const url = URL.createObjectURL(
      new Blob([aCsv(r.incluidos, (e) => ESTATUS[e].texto)], { type: 'text/csv;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `sipinna-proespinna-${alcance}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const vacio = r.incluidos.length === 0;

  return (
    <>
      <Encabezado
        titulo="Reportes y estadísticas"
        subtitulo="Totales del formato PROESPINNA."
        accion={
          Platform.OS === 'web' && !vacio ? (
            <Boton texto="Descargar CSV" icono="download-outline" onPress={descargar} />
          ) : null
        }
      />
      {!puedeVer ? <Aviso texto="Los reportes usan los registros de seguimiento y tu cuenta no tiene ese permiso." /> : null}
      {error ? <Aviso tono="error" texto={error} /> : null}
      {puedeVer && !registros && !error ? <ActivityIndicator style={styles.cargando} color={colors.primary} /> : null}

      {registros ? (
        <>
          <Opciones<Alcance>
            etiqueta="Qué registros contar"
            valor={alcance}
            onCambiar={setAlcance}
            opciones={[
              { valor: 'aprobados', texto: 'Solo aprobados' },
              { valor: 'enviados', texto: 'Todos los enviados' },
            ]}
          />
          <View style={styles.filtros}>
            <Selector etiqueta="Periodo" todos="Todos" opciones={opciones(registros, opcionesDe.periodo)} valor={periodo} onCambiar={setPeriodo} />
            <Selector etiqueta="Secretaría" todos="Todas" opciones={opciones(registros, opcionesDe.secretaria)} valor={secretaria} onCambiar={setSecretaria} />
          </View>
          {alcance === 'enviados' ? (
            <Aviso texto="Estos totales incluyen registros por revisar y observados: pueden cambiar." />
          ) : null}

          {vacio ? (
            <EstadoVacio
              icono="bar-chart-outline"
              titulo="No hay registros que contar"
              texto={
                alcance === 'aprobados' && r.filtrados.length
                  ? 'Hay registros enviados, pero ninguno aprobado con estos filtros.'
                  : 'Ningún registro coincide con estos filtros.'
              }
            />
          ) : (
            <>
              <Indicadores>
                <Indicador titulo="NNA beneficiados" valor={r.nna} />
                <Indicador titulo="Registros" valor={r.incluidos.length} />
                <Indicador titulo="Actividades realizadas" valor={r.actividades} />
                <Indicador titulo="Secretarías" valor={r.secretarias.length} />
              </Indicadores>
              <Text style={styles.nota}>
                «Actividades realizadas» suma el número de jornadas, talleres, campañas, cursos o pláticas de cada registro.
                Una misma niña, niño o adolescente puede contarse más de una vez si participó en varias acciones.
              </Text>
              <Seccion titulo="NNA por sexo y edad">
                <View style={styles.poblacion}>
                  <TablaPoblacion valores={r.poblacion} total={r.nna} />
                </View>
              </Seccion>
              <TablaGrupos titulo="Por objetivo prioritario" columna="Objetivo" filas={r.objetivos} />
              <TablaGrupos titulo="Por secretaría" columna="Secretaría" filas={r.secretarias} />
              <TablaGrupos titulo="Por estrategia" columna="Estrategia" filas={r.estrategias} />
              <TablaGrupos titulo="Por cobertura" columna="Cobertura" filas={r.coberturas} />
              {r.municipios.length ? (
                <>
                  <TablaGrupos titulo="Acciones por municipio" columna="Municipio" filas={r.municipios} sinNna />
                  <Text style={styles.nota}>
                    Solo acciones municipales. No hay NNA por municipio porque el formato no los desglosa; una acción
                    en varios municipios cuenta en cada uno.
                  </Text>
                </>
              ) : null}
            </>
          )}
          {r.estatus.length ? <TablaGrupos titulo="Todos los enviados, por estatus" columna="Estatus" filas={r.estatus} /> : null}
        </>
      ) : null}
    </>
  );
}

function TablaGrupos({ titulo, columna, filas, sinNna }: { titulo: string; columna: string; filas: Grupo[]; sinNna?: boolean }) {
  const columnas: Columna<Grupo>[] = [
    { titulo: columna, peso: 6, render: (g) => <Celda fuerte>{g.texto}</Celda> },
    { titulo: 'Acciones', peso: 1.4, alinear: 'derecha', render: (g) => <Celda>{numero(g.registros)}</Celda> },
  ];
  if (!sinNna) {
    columnas.push({ titulo: 'NNA', peso: 1.4, alinear: 'derecha', render: (g) => <Celda>{numero(g.nna)}</Celda> });
  }
  return (
    <View style={styles.grupo}>
      <Text style={styles.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      <Tabla columnas={columnas} filas={filas} clave={(g) => g.clave} anchoMinimo={480} />
    </View>
  );
}

const styles = StyleSheet.create({
  cargando: { paddingVertical: 48 },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  poblacion: { padding: 20 },
  grupo: { gap: 10 },
  titulo: { fontSize: 17, fontWeight: '700', color: colors.text },
  nota: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
