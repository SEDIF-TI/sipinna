import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatearFecha } from '../../api/admin';
import {
  ESTATUS,
  Estatus,
  nombreMes,
  Periodo,
  periodosApi,
  proespinnaApi,
  Registro,
  ResumenSeguimiento,
  seguimientoApi,
} from '../../api/proespinna';
import { ROLES } from '../../auth/types';
import { useSesion } from '../../auth/AuthContext';
import { Aviso, Boton, Campo, Opciones } from '../../components/form';
import Paginador from '../../components/Paginador';
import Selector from '../../components/Selector';
import Tabla, { Celda, Columna } from '../../components/Tabla';
import { Encabezado, EstadoVacio } from '../../components/ui';
import { usePaginado, useDiferido } from '../../hooks/usePaginado';
import { colors } from '../../theme';

type Filtro = 'ENVIADO' | 'OBSERVADO' | 'APROBADO' | 'TODOS';

const TITULO: Record<Filtro, string> = {
  ENVIADO: 'Por revisar',
  OBSERVADO: 'Observados',
  APROBADO: 'Aprobados',
  TODOS: 'Todos los registros enviados',
};

/** Para el revisor, ENVIADO se lee "Por revisar". */
export function textoEstatusRevisor(e: Estatus) {
  return e === 'ENVIADO' ? 'Por revisar' : ESTATUS[e].texto;
}

type Props = { onAbrir: (id: number) => void; mensaje?: string };

export default function SeguimientoBandejaScreen({ onAbrir, mensaje }: Props) {
  const { token, usuario } = useSesion();
  const [resumen, setResumen] = useState<ResumenSeguimiento | null>(null);
  const [secretarias, setSecretarias] = useState<{ valor: string; texto: string }[]>([]);
  const [periodosCatalogo, setPeriodosCatalogo] = useState<Periodo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('ENVIADO');
  const [secretariaId, setSecretariaId] = useState('');
  const [periodoId, setPeriodoId] = useState('');
  const [buscar, setBuscar] = useState('');

  // Resumen y catálogos de los filtros. Solo el superadmin ve todos los periodos;
  // el administrador ve los abiertos y los que aparecen en la bandeja.
  useEffect(() => {
    let cancelado = false;
    const periodos =
      usuario.rol === ROLES.SUPERADMINISTRADOR ? periodosApi.listar(token) : proespinnaApi.periodosAbiertos(token);
    Promise.all([seguimientoApi.resumen(token), proespinnaApi.secretarias(token), periodos.catch((): Periodo[] => [])])
      .then(([s, sec, p]) => {
        if (cancelado) return;
        setResumen(s);
        setSecretarias(sec.map((x) => ({ valor: String(x.id), texto: x.nombre })));
        setPeriodosCatalogo(p);
      })
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : 'No se pudo cargar el resumen.'));
    return () => {
      cancelado = true;
    };
  }, [token, usuario.rol]);

  // El filtro y la paginación los hace el backend.
  const q = useDiferido(buscar.trim());
  const pedir = useCallback(
    (page: number) =>
      seguimientoApi.bandeja(token, {
        page,
        size: 10,
        q,
        estatus: filtro === 'TODOS' ? undefined : filtro,
        secretariaId: secretariaId ? Number(secretariaId) : undefined,
        periodoId: periodoId ? Number(periodoId) : undefined,
      }),
    [token, q, filtro, secretariaId, periodoId],
  );
  const lista = usePaginado(pedir);

  const periodos = useMemo(
    () =>
      unicos([
        ...periodosCatalogo.map((p): [number, string] => [p.id, p.etiqueta]),
        ...lista.filas.map((r): [number, string] => [r.periodo.id, r.periodo.etiqueta]),
      ]).map((o) => ({ valor: String(o.valor), texto: o.texto })),
    [periodosCatalogo, lista.filas],
  );

  const columnas: Columna<Registro>[] = [
    { titulo: 'Secretaría', peso: 1.6, render: (r) => <Celda fuerte>{r.secretaria.clave || r.secretaria.nombre}</Celda> },
    {
      titulo: 'Programa o actividad',
      peso: 4,
      render: (r) => (
        <View style={styles.dosLineas}>
          <Celda fuerte>{r.nombreActividad}</Celda>
          <Celda tenue>
            {r.periodo.etiqueta}
            {r.mesReportado ? ` (${nombreMes(r.mesReportado)})` : ''} · por {r.creadoPor}
          </Celda>
        </View>
      ),
    },
    { titulo: 'Estrategia', peso: 1.3, render: (r) => <Celda>{r.estrategia.clave}</Celda> },
    { titulo: 'NNA', peso: 1, alinear: 'derecha', render: (r) => <Celda>{r.totalNna}</Celda> },
    { titulo: 'Enviado', peso: 2, render: (r) => <Celda tenue>{formatearFecha(r.fechaEnvio)}</Celda> },
    {
      titulo: 'Estatus',
      peso: 1.8,
      render: (r) => (
        <View style={[styles.pastilla, { backgroundColor: ESTATUS[r.estatus].fondo }]}>
          <Text style={[styles.pastillaTexto, { color: ESTATUS[r.estatus].color }]}>{textoEstatusRevisor(r.estatus)}</Text>
        </View>
      ),
    },
    {
      titulo: 'Acción',
      peso: 1.6,
      alinear: 'derecha',
      render: (r) =>
        r.estatus === 'ENVIADO' || r.estatus === 'EN_REVISION' ? (
          <Boton compacto texto="Revisar" onPress={() => onAbrir(r.id)} />
        ) : (
          <Boton compacto variante="secundario" texto="Ver" onPress={() => onAbrir(r.id)} />
        ),
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Seguimiento de registros"
        subtitulo="Revisa lo que enviaron las secretarías: apruébalo o regrésalo con observaciones."
      />

      {mensaje ? <Aviso tono="exito" texto={mensaje} /> : null}
      {error || lista.error ? <Aviso tono="error" texto={(error ?? lista.error)!} /> : null}

      <View style={styles.tarjetas}>
        <Contador titulo="Por revisar" valor={resumen?.porRevisar} color="#1D4ED8" activo={filtro === 'ENVIADO'} onPress={() => setFiltro('ENVIADO')} />
        <Contador titulo="Observados" valor={resumen?.observados} color="#B3261E" activo={filtro === 'OBSERVADO'} onPress={() => setFiltro('OBSERVADO')} />
        <Contador titulo="Aprobados" valor={resumen?.aprobados} color="#1E7B34" activo={filtro === 'APROBADO'} onPress={() => setFiltro('APROBADO')} />
        <Contador titulo="Borradores en captura" valor={resumen?.borradores} nota="Aún no los envían" />
      </View>

      <View style={styles.filtros}>
        <Opciones<Filtro>
          etiqueta="Estatus"
          valor={filtro}
          onCambiar={setFiltro}
          opciones={(['ENVIADO', 'OBSERVADO', 'APROBADO', 'TODOS'] as Filtro[]).map((f) => ({ valor: f, texto: f === 'TODOS' ? 'Todos' : TITULO[f] }))}
        />
      </View>
      <View style={styles.filtros}>
        <View style={styles.buscar}>
          <Campo etiqueta="Buscar" placeholder="Nombre, descripción o acción puntual" value={buscar} onChangeText={setBuscar} />
        </View>
        <Selector etiqueta="Secretaría" todos="Todas" opciones={secretarias} valor={secretariaId} onCambiar={setSecretariaId} />
        <Selector etiqueta="Periodo" todos="Todos" opciones={periodos} valor={periodoId} onCambiar={setPeriodoId} />
      </View>

      <Text style={styles.tituloTabla} accessibilityRole="header">
        {TITULO[filtro]}
        {lista.info ? ` (${lista.info.totalElements})` : ''}
      </Text>
      {lista.primeraCarga ? (
        <ActivityIndicator style={styles.cargando} color={colors.primary} />
      ) : (
        <Tabla
          columnas={columnas}
          filas={lista.filas}
          clave={(r) => r.id}
          anchoMinimo={960}
          vacio={
            <EstadoVacio
              icono="checkmark-done-outline"
              titulo={filtro === 'ENVIADO' ? 'No hay nada por revisar' : 'Sin registros'}
              texto={
                filtro === 'ENVIADO'
                  ? 'Cuando una secretaría envíe un registro, aparecerá aquí.'
                  : 'Ningún registro coincide con los filtros.'
              }
            />
          }
        />
      )}
      <Paginador info={lista.info} onIr={lista.irA} cargando={lista.cargando} />
      <Text style={styles.nota}>Los borradores no aparecen aquí hasta que la secretaría los envía.</Text>
    </>
  );
}

function Contador({
  titulo,
  valor,
  color,
  nota,
  activo,
  onPress,
}: {
  titulo: string;
  valor?: number;
  color?: string;
  nota?: string;
  activo?: boolean;
  onPress?: () => void;
}) {
  const contenido = (
    <>
      <Text style={styles.contadorTitulo}>{titulo}</Text>
      <Text style={[styles.contadorValor, color ? { color } : null]}>{valor ?? '—'}</Text>
      {nota ? <Text style={styles.nota}>{nota}</Text> : null}
    </>
  );
  if (!onPress) return <View style={styles.contador}>{contenido}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      accessibilityLabel={`${titulo}: ${valor ?? 'sin dato'}. Filtrar`}
      style={[styles.contador, activo && styles.contadorActivo]}
    >
      {contenido}
    </Pressable>
  );
}

function unicos(pares: [number, string][]) {
  const m = new Map<number, string>();
  pares.forEach(([id, texto]) => m.set(id, texto));
  return [...m.entries()].map(([valor, texto]) => ({ valor, texto }));
}

const styles = StyleSheet.create({
  tarjetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  contador: {
    flexGrow: 1,
    flexBasis: 190,
    gap: 6,
    padding: 18,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E4E4EA',
    backgroundColor: colors.surface,
  },
  contadorActivo: { borderColor: colors.primary },
  contadorTitulo: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  contadorValor: { fontSize: 32, fontWeight: '700', color: colors.text },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  buscar: { flexGrow: 2, flexBasis: 280 },
  tituloTabla: { fontSize: 17, fontWeight: '700', color: colors.text },
  dosLineas: { gap: 2 },
  pastilla: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  pastillaTexto: { fontSize: 12, fontWeight: '600' },
  cargando: { paddingVertical: 48 },
  nota: { fontSize: 12, color: colors.textMuted },
});
