import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ApiError } from '../../api/client';
import {
  AccionPuntual,
  Beneficiarios,
  BENEFICIARIOS_VACIOS,
  Cobertura,
  dmyAIso,
  EDADES,
  esEditable,
  ESTATUS,
  FILAS_BENEFICIARIOS,
  isoADmy,
  HistorialItem,
  ItemCatalogo,
  mesesDelTrimestre,
  nombreMes,
  Objetivo,
  Periodo,
  proespinnaApi,
  Registro,
  RegistroDatos,
  totalBeneficiarios,
} from '../../api/proespinna';
import { useSesion } from '../../auth/AuthContext';
import { Aviso, Boton, Campo, Dialogo, Opciones } from '../../components/form';
import CampoFecha from '../../components/CampoFecha';
import { Historial } from '../../components/DetalleRegistro';
import { colors, radius } from '../../theme';

type Props = {
  id: number | null; // null = nuevo
  onVolver: (mensaje?: string) => void;
};

type Catalogos = {
  objetivos: Objetivo[];
  acciones: AccionPuntual[];
  municipios: ItemCatalogo[];
  periodos: Periodo[];
  secretarias: ItemCatalogo[];
};

const sinContorno = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

export default function CapturaFormScreen({ id, onVolver }: Props) {
  const { token, usuario } = useSesion();
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [registro, setRegistro] = useState<Registro | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.all([
      proespinnaApi.objetivos(token),
      proespinnaApi.acciones(token),
      proespinnaApi.municipios(token),
      proespinnaApi.periodosAbiertos(token),
      // Si este catálogo falla, las asociadas se pueden escribir en "Otros".
      proespinnaApi.secretarias(token).catch((): ItemCatalogo[] => []),
      id ? proespinnaApi.obtener(token, id) : Promise.resolve(null),
    ])
      .then(([objetivos, acciones, municipios, periodos, secretarias, r]) => {
        if (cancelado) return;
        setCatalogos({ objetivos, acciones, municipios, periodos, secretarias });
        setRegistro(r);
      })
      .catch((e) => !cancelado && setErrorCarga(e instanceof Error ? e.message : 'No se pudo cargar el formulario.'));
    return () => {
      cancelado = true;
    };
  }, [id, token]);

  if (errorCarga) {
    return (
      <View style={styles.gap}>
        <Aviso tono="error" texto={errorCarga} />
        <Boton variante="secundario" texto="Volver a mis registros" onPress={() => onVolver()} />
      </View>
    );
  }
  if (!catalogos || (id && !registro)) {
    return <ActivityIndicator style={styles.cargando} color={colors.primary} />;
  }
  return (
    <Formulario
      key={registro?.id ?? 'nuevo'}
      registro={registro}
      catalogos={catalogos}
      secretaria={usuario.secretaria ?? ''}
      onVolver={onVolver}
    />
  );
}

function Formulario({
  registro: inicial,
  catalogos,
  secretaria,
  onVolver,
}: {
  registro: Registro | null;
  catalogos: Catalogos;
  secretaria: string;
  onVolver: (mensaje?: string) => void;
}) {
  const { token } = useSesion();
  const [registro, setRegistro] = useState<Registro | null>(inicial);
  const editable = !registro || esEditable(registro.estatus);

  const [periodoId, setPeriodoId] = useState<number | null>(inicial?.periodo.id ?? catalogos.periodos[0]?.id ?? null);
  const [mes, setMes] = useState<number | null>(inicial?.mesReportado ?? null);
  const [objetivoId, setObjetivoId] = useState<number | null>(
    () =>
      inicial?.objetivo?.id ??
      catalogos.objetivos.find((o) => o.estrategias.some((e) => e.id === inicial?.estrategia.id))?.id ??
      null,
  );
  const [estrategiaId, setEstrategiaId] = useState<number | null>(inicial?.estrategia.id ?? null);
  const [accionId, setAccionId] = useState<number | null>(inicial?.accionPuntualId ?? null);
  const [asociadaIds, setAsociadaIds] = useState<number[]>(inicial?.asociadas.map((a) => a.id) ?? []);
  const [otrasAsociadas, setOtrasAsociadas] = useState(inicial?.otrasAsociadas ?? '');
  const [nombreActividad, setNombreActividad] = useState(inicial?.nombreActividad ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [numeroActividades, setNumeroActividades] = useState(String(inicial?.numeroActividades ?? 1));
  const [cobertura, setCobertura] = useState<Cobertura>(inicial?.cobertura ?? 'ESTATAL');
  const [municipioIds, setMunicipioIds] = useState<number[]>(inicial?.municipios.map((m) => m.id) ?? []);
  const [fechaInicio, setFechaInicio] = useState(isoADmy(inicial?.fechaInicio));
  const [fechaConclusion, setFechaConclusion] = useState(isoADmy(inicial?.fechaConclusion));
  const [beneficiarios, setBeneficiarios] = useState<Beneficiarios>(inicial?.beneficiarios ?? BENEFICIARIOS_VACIOS);
  const [comentarios, setComentarios] = useState(inicial?.comentarios ?? '');

  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);
  const [guardando, setGuardando] = useState<'borrador' | 'envio' | null>(null);
  const [confirmarEnvio, setConfirmarEnvio] = useState(false);
  const [eligiendo, setEligiendo] = useState<'estrategia' | 'accion' | null>(null);
  const [historial, setHistorial] = useState<HistorialItem[] | null>(null);
  const esReenvio = registro?.estatus === 'OBSERVADO';
  const registroId = registro?.id;

  // Historial de estatus del registro (se vuelve a pedir si cambia de id al crearse).
  useEffect(() => {
    if (!registroId) return;
    let cancelado = false;
    proespinnaApi
      .historial(token, registroId)
      .then((h) => !cancelado && setHistorial(h))
      .catch(() => !cancelado && setHistorial([]));
    return () => {
      cancelado = true;
    };
  }, [registroId, token]);

  // El periodo del registro puede ya estar cerrado; se muestra igual.
  const periodos = useMemo(() => {
    const lista = [...catalogos.periodos];
    if (inicial && !lista.some((p) => p.id === inicial.periodo.id)) lista.push(inicial.periodo);
    return lista;
  }, [catalogos.periodos, inicial]);

  // Sin trimestre abierto el backend rechaza guardar o enviar.
  const sinPeriodo = editable && !periodos.some((p) => p.abierto);
  const periodo = periodos.find((p) => p.id === periodoId) ?? null;
  const meses = periodo ? mesesDelTrimestre(periodo.trimestre) : [];
  const objetivo = catalogos.objetivos.find((o) => o.id === objetivoId) ?? null;
  const estrategias = objetivo?.estrategias ?? [];
  const estrategia = estrategias.find((e) => e.id === estrategiaId) ?? null;
  const acciones = catalogos.acciones.filter((a) => a.estrategiaId === estrategiaId);
  const accion = acciones.find((a) => a.id === accionId) ?? null;
  // Registro anterior al catálogo: la acción era texto libre y hay que elegirla.
  const accionAnterior = inicial && !inicial.accionPuntualId ? inicial.accionPuntual : null;
  // La responsable no puede ser asociada (se compara por nombre; el backend lo valida por id).
  const dependencias = catalogos.secretarias.filter((s) => s.nombre !== secretaria);
  const total = totalBeneficiarios(beneficiarios);
  const mesInicial = periodo && mes ? `${periodo.anio}-${String(mes).padStart(2, '0')}-01` : periodo?.fechaInicio;

  // Al cambiar un nivel se limpia lo que ya no le pertenece.
  const cambiarPeriodo = (id: number) => {
    setPeriodoId(id);
    const p = periodos.find((x) => x.id === id);
    if (mes && p && !mesesDelTrimestre(p.trimestre).includes(mes)) setMes(null);
  };
  const cambiarObjetivo = (id: number) => {
    setObjetivoId(id);
    if (!catalogos.objetivos.find((o) => o.id === id)?.estrategias.some((e) => e.id === estrategiaId)) {
      setEstrategiaId(null);
      setAccionId(null);
    }
  };
  const cambiarEstrategia = (id: number) => {
    setEstrategiaId(id);
    if (!catalogos.acciones.some((a) => a.id === accionId && a.estrategiaId === id)) setAccionId(null);
  };

  const validar = (paraEnviar: boolean): RegistroDatos | null => {
    const e: Record<string, string> = {};
    const ini = dmyAIso(fechaInicio);
    const fin = dmyAIso(fechaConclusion);
    const actividades = Number(numeroActividades);
    if (!periodoId) e.periodoId = 'Elige el periodo.';
    if (!mes) e.mesReportado = 'Elige el mes que reportas.';
    if (!objetivoId) e.objetivo = 'Elige el objetivo prioritario.';
    if (!estrategiaId) e.estrategiaId = 'Elige la estrategia.';
    if (!accionId) e.accionPuntualId = 'Elige la acción puntual.';
    if (!nombreActividad.trim()) e.nombreActividad = 'Escribe el nombre del programa o actividad.';
    if (!descripcion.trim()) e.descripcion = 'Escribe la descripción.';
    if (!Number.isInteger(actividades) || actividades < 1 || actividades > 100000)
      e.numeroActividades = 'Escribe cuántas actividades se hicieron (al menos 1).';
    if (cobertura === 'MUNICIPAL' && municipioIds.length === 0) e.municipioIds = 'Selecciona al menos un municipio.';
    if (!ini) e.fechaInicio = 'Escribe la fecha como DD/MM/AAAA.';
    if (!fin) e.fechaConclusion = 'Escribe la fecha como DD/MM/AAAA.';
    if (ini && fin && fin < ini) e.fechaConclusion = 'No puede ser antes de la fecha de inicio.';
    if (paraEnviar && total === 0) e.beneficiarios = 'Registra al menos una niña, niño o adolescente beneficiado antes de enviar.';
    setErrores(e);
    if (Object.keys(e).length) {
      setErrorGeneral('Revisa los campos marcados.');
      return null;
    }
    setErrorGeneral(null);
    return {
      periodoId: periodoId!,
      mesReportado: mes!,
      estrategiaId: estrategiaId!,
      accionPuntualId: accionId!,
      asociadaIds,
      otrasAsociadas: otrasAsociadas.trim() || null,
      nombreActividad: nombreActividad.trim(),
      descripcion: descripcion.trim(),
      numeroActividades: actividades,
      cobertura,
      municipioIds: cobertura === 'MUNICIPAL' ? municipioIds : [],
      fechaInicio: ini!,
      fechaConclusion: fin!,
      beneficiarios,
      comentarios: comentarios.trim() || null,
    };
  };

  const persistir = async (datos: RegistroDatos) => {
    const r = registro ? await proespinnaApi.editar(token, registro.id, datos) : await proespinnaApi.crear(token, datos);
    setRegistro(r);
    return r;
  };

  const mostrarError = (e: unknown) => {
    if (e instanceof ApiError && e.detalles) {
      setErrores(e.detalles);
      setErrorGeneral('Revisa los campos marcados.');
    } else {
      setErrorGeneral(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  };

  const guardarBorrador = async () => {
    const datos = validar(false);
    if (!datos) return;
    setGuardando('borrador');
    try {
      await persistir(datos);
      const ahora = new Date();
      setGuardado(`${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`);
    } catch (e) {
      mostrarError(e);
    } finally {
      setGuardando(null);
    }
  };

  const pedirEnvio = () => {
    if (validar(true)) setConfirmarEnvio(true);
  };

  const enviar = async () => {
    const datos = validar(true);
    if (!datos) {
      setConfirmarEnvio(false);
      return;
    }
    setGuardando('envio');
    try {
      const r = await persistir(datos);
      await proespinnaApi.enviar(token, r.id);
      onVolver(`Se ${esReenvio ? 'reenvió' : 'envió'} «${r.nombreActividad}» a revisión.`);
    } catch (e) {
      setConfirmarEnvio(false);
      mostrarError(e);
      setGuardando(null);
    }
  };

  const estatus = registro ? ESTATUS[registro.estatus] : { texto: 'Nuevo', fondo: '#EEEEF2', color: '#45455A' };

  return (
    <View style={styles.gap}>
      <View style={styles.encabezado}>
        <View style={styles.encabezadoTextos}>
          <Pressable onPress={() => onVolver()} accessibilityRole="link" style={styles.migas}>
            <Ionicons name="chevron-back" size={16} color={colors.link} />
            <Text style={styles.link}>Mis registros</Text>
          </Pressable>
          <Text style={styles.titulo} accessibilityRole="header">
            {registro ? 'Registro PROESPINNA' : 'Nuevo registro PROESPINNA'}
          </Text>
          <Text style={styles.subtitulo}>
            {secretaria}
            {editable ? ' · Los campos con * son obligatorios.' : ''}
          </Text>
        </View>
        <View style={[styles.pastilla, { backgroundColor: estatus.fondo }]}>
          <Text style={[styles.pastillaTexto, { color: estatus.color }]}>{estatus.texto}</Text>
        </View>
      </View>

      {!editable ? (
        <Aviso texto="Este registro ya se envió y no se puede modificar. Solo se edita si el administrador lo regresa con observaciones." />
      ) : null}
      {sinPeriodo ? (
        <Aviso
          tono="error"
          texto="No hay ningún periodo de captura abierto, así que no se puede guardar ni enviar. Cuando la Secretaría Ejecutiva abra un trimestre podrás registrar acciones."
        />
      ) : null}
      {registro?.estatus === 'OBSERVADO' ? (
        <View style={styles.observacion}>
          <Text style={styles.observacionTitulo}>El administrador pidió correcciones</Text>
          {registro.observacion ? <Text style={styles.observacionTexto}>«{registro.observacion}»</Text> : null}
          <Text style={styles.observacionTexto}>Corrige el registro y vuelve a enviarlo a revisión.</Text>
        </View>
      ) : null}

      <Tarjeta titulo="1. Periodo">
        <Opciones<number>
          etiqueta="Periodo *"
          valor={periodoId}
          onCambiar={cambiarPeriodo}
          deshabilitado={!editable}
          error={errores.periodoId}
          ayuda="Solo aparecen los trimestres abiertos."
          vacio="No hay trimestres abiertos."
          opciones={periodos.map((p) => ({ valor: p.id, texto: p.etiqueta }))}
        />
        <Opciones<number>
          etiqueta="Mes que reportas *"
          valor={mes}
          onCambiar={setMes}
          deshabilitado={!editable}
          error={errores.mesReportado}
          ayuda="Mes del trimestre en que se hicieron las actividades."
          vacio="Elige primero el periodo."
          opciones={meses.map((m) => ({ valor: m, texto: nombreMes(m) }))}
        />
      </Tarjeta>

      <Tarjeta titulo="2. Objetivo, estrategia y acción puntual" subtitulo="Del Programa Estatal de Protección de NNA (PROESPINNA)">
        <Opciones<number>
          etiqueta="Objetivo prioritario *"
          valor={objetivoId}
          onCambiar={cambiarObjetivo}
          deshabilitado={!editable}
          error={errores.objetivo}
          opciones={catalogos.objetivos.map((o) => ({ valor: o.id, texto: `${o.clave}. ${o.nombre}` }))}
        />
        {objetivo ? <Text style={styles.cajaGris}>{objetivo.descripcion}</Text> : null}

        <BotonCatalogo
          etiqueta="Estrategia *"
          vacio={objetivo ? 'Elige una estrategia' : 'Elige primero el objetivo'}
          item={estrategia}
          error={errores.estrategiaId}
          deshabilitado={!editable || !objetivo}
          onPress={() => setEligiendo('estrategia')}
        />
        <BotonCatalogo
          etiqueta="Acción puntual *"
          vacio={estrategia ? 'Elige una acción puntual' : 'Elige primero la estrategia'}
          item={accion}
          error={errores.accionPuntualId}
          deshabilitado={!editable || !estrategia}
          onPress={() => setEligiendo('accion')}
        />
        {accionAnterior && !accionId ? (
          <Aviso
            texto={`Este registro se capturó antes del catálogo de acciones puntuales. Lo que se escribió fue: «${accionAnterior}». Elige la acción del catálogo que le corresponde.`}
          />
        ) : null}
      </Tarjeta>

      <Tarjeta titulo="3. Acción realizada">
        <Campo
          etiqueta="Nombre del programa o actividad *"
          placeholder="ej. Jornada de vacunación escolar"
          value={nombreActividad}
          onChangeText={setNombreActividad}
          maxLength={255}
          deshabilitado={!editable}
          error={errores.nombreActividad}
        />
        <Campo
          etiqueta="Descripción *"
          placeholder="Describe qué se hizo, cómo y con quién."
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
          maxLength={4000}
          deshabilitado={!editable}
          error={errores.descripcion}
          ayuda={`${descripcion.length} / 4000`}
          style={styles.areaLarga}
        />
        <Campo
          etiqueta="Número de actividades *"
          value={numeroActividades}
          onChangeText={(t) => setNumeroActividades(t.replace(/\D/g, ''))}
          keyboardType="number-pad"
          maxLength={6}
          deshabilitado={!editable}
          error={errores.numeroActividades}
          ayuda="Jornadas, talleres, campañas, cursos, pláticas o foros realizados en el mes."
          style={styles.numero}
        />
      </Tarjeta>

      <Tarjeta titulo="4. Dependencias asociadas" subtitulo="Quiénes colaboraron con tu secretaría. Si nadie, déjalo vacío (No aplica).">
        <SelectorVarios
          etiqueta="Dependencias del catálogo"
          buscarEtiqueta="Buscar dependencia"
          items={dependencias}
          seleccionados={asociadaIds}
          onCambiar={setAsociadaIds}
          deshabilitado={!editable}
          error={errores.asociadaIds}
        />
        <Campo
          etiqueta="Otros"
          placeholder="Organizaciones, empresas o municipios que no están en la lista"
          value={otrasAsociadas}
          onChangeText={setOtrasAsociadas}
          maxLength={255}
          deshabilitado={!editable}
          error={errores.otrasAsociadas}
          ayuda="Opcional. Sepáralos con punto y coma."
        />
      </Tarjeta>

      <Tarjeta titulo="5. Cobertura y fechas">
        <Opciones<Cobertura>
          etiqueta="Cobertura *"
          valor={cobertura}
          onCambiar={setCobertura}
          deshabilitado={!editable}
          ayuda={cobertura === 'ESTATAL' ? 'La acción aplica a todo el estado de Puebla.' : undefined}
          opciones={[
            { valor: 'ESTATAL', texto: 'Estatal' },
            { valor: 'MUNICIPAL', texto: 'Municipal' },
          ]}
        />
        {cobertura === 'MUNICIPAL' ? (
          <SelectorVarios
            etiqueta="Municipios *"
            buscarEtiqueta="Buscar municipio"
            items={catalogos.municipios}
            seleccionados={municipioIds}
            onCambiar={setMunicipioIds}
            deshabilitado={!editable}
            error={errores.municipioIds}
          />
        ) : null}
        <View style={styles.fila}>
          <View style={styles.mitad}>
            <CampoFecha
              etiqueta="Fecha de inicio *"
              valor={fechaInicio}
              onCambiar={setFechaInicio}
              mesInicial={mesInicial}
              deshabilitado={!editable}
              error={errores.fechaInicio}
            />
          </View>
          <View style={styles.mitad}>
            <CampoFecha
              etiqueta="Fecha de conclusión *"
              valor={fechaConclusion}
              onCambiar={setFechaConclusion}
              minima={dmyAIso(fechaInicio)}
              mesInicial={mesInicial}
              deshabilitado={!editable}
              error={errores.fechaConclusion}
              ayuda="No puede ser antes de la fecha de inicio."
            />
          </View>
        </View>
      </Tarjeta>

      <Tarjeta titulo="6. Población beneficiada *" subtitulo="Número de niñas, niños y adolescentes por sexo y edad">
        <TablaBeneficiarios valores={beneficiarios} onCambiar={setBeneficiarios} deshabilitado={!editable} />
        {errores.beneficiarios ? <Text style={styles.error}>{errores.beneficiarios}</Text> : null}
        <Text style={styles.ayuda}>
          Para enviar el registro debe haber al menos una niña, niño o adolescente beneficiado. El borrador se puede guardar en ceros.
        </Text>
      </Tarjeta>

      <Tarjeta titulo="7. Comentarios">
        <Campo
          etiqueta="Comentarios"
          placeholder="Opcional: cualquier dato que ayude a revisar el registro."
          value={comentarios}
          onChangeText={setComentarios}
          multiline
          maxLength={2000}
          deshabilitado={!editable}
          error={errores.comentarios}
          style={styles.areaCorta}
        />
      </Tarjeta>

      {registro ? (
        <Tarjeta titulo="Historial">
          {historial ? <Historial items={historial} /> : <ActivityIndicator color={colors.primary} />}
        </Tarjeta>
      ) : null}

      {errorGeneral ? <Aviso tono="error" texto={errorGeneral} /> : null}

      <View style={styles.barra}>
        <Text style={styles.ayuda}>{guardado ? `Guardado a las ${guardado}` : registro ? '' : 'Aún no se ha guardado'}</Text>
        <View style={styles.botones}>
          <Boton variante="secundario" texto={editable ? 'Cancelar' : 'Volver'} onPress={() => onVolver()} />
          {editable ? (
            <>
              <Boton
                variante="secundario"
                texto="Guardar borrador"
                cargando={guardando === 'borrador'}
                deshabilitado={sinPeriodo}
                onPress={guardarBorrador}
              />
              <Boton
                texto={esReenvio ? 'Reenviar a revisión' : 'Enviar a revisión'}
                icono="paper-plane-outline"
                deshabilitado={!!guardando || sinPeriodo}
                onPress={pedirEnvio}
              />
            </>
          ) : null}
        </View>
      </View>

      <Dialogo
        visible={confirmarEnvio}
        titulo={esReenvio ? '¿Reenviar a revisión?' : '¿Enviar a revisión?'}
        ancho={460}
        onCerrar={() => setConfirmarEnvio(false)}
        pie={
          <>
            <Boton variante="secundario" texto="Seguir editando" onPress={() => setConfirmarEnvio(false)} />
            <Boton texto="Enviar" cargando={guardando === 'envio'} onPress={enviar} />
          </>
        }
      >
        <Text style={styles.texto}>
          Ya no podrás editarlo, a menos que el administrador te lo regrese con observaciones. Total de NNA beneficiados:{' '}
          <Text style={styles.negrita}>{total}</Text>.
        </Text>
      </Dialogo>

      <SelectorCatalogo
        visible={eligiendo === 'estrategia'}
        titulo={objetivo ? `Estrategias del objetivo ${objetivo.clave}. ${objetivo.nombre}` : 'Elige la estrategia'}
        items={estrategias}
        valor={estrategiaId}
        placeholder="Clave o palabra, ej. 1.2 o nutrición"
        onElegir={(v) => {
          cambiarEstrategia(v);
          setEligiendo(null);
        }}
        onCerrar={() => setEligiendo(null)}
      />
      <SelectorCatalogo
        visible={eligiendo === 'accion'}
        titulo={estrategia ? `Acciones de la estrategia ${estrategia.clave}` : 'Elige la acción puntual'}
        items={acciones}
        valor={accionId}
        placeholder="Clave o palabra, ej. 1.2.3 o vacunación"
        onElegir={(v) => {
          setAccionId(v);
          setEligiendo(null);
        }}
        onCerrar={() => setEligiendo(null)}
      />
    </View>
  );
}

function Tarjeta({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <View style={styles.tarjeta}>
      <View style={styles.tarjetaEncabezado}>
        <Text style={styles.tarjetaTitulo} accessibilityRole="header">
          {titulo}
        </Text>
        {subtitulo ? <Text style={styles.ayuda}>{subtitulo}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Botón que muestra la opción elegida (clave + texto completo) y abre su lista. */
function BotonCatalogo({
  etiqueta,
  vacio,
  item,
  error,
  deshabilitado,
  onPress,
}: {
  etiqueta: string;
  vacio: string;
  item: { clave: string; nombre: string } | null;
  error?: string;
  deshabilitado?: boolean;
  onPress: () => void;
}) {
  const nombre = etiqueta.replace(' *', '');
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Pressable
        onPress={onPress}
        disabled={deshabilitado}
        accessibilityRole="button"
        accessibilityLabel={item ? `${nombre} ${item.clave}. Cambiar` : `${nombre}: ${vacio}`}
        style={[styles.selector, !!error && styles.selectorError, deshabilitado && styles.deshabilitado]}
      >
        <Text style={[styles.selectorTexto, !item && styles.placeholder]} numberOfLines={1}>
          {item ? `${item.clave} — ${item.nombre}` : vacio}
        </Text>
        {deshabilitado ? null : <Ionicons name="chevron-down" size={18} color={colors.icon} />}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {item ? (
        <Text style={styles.cajaGris}>
          <Text style={styles.negrita}>{item.clave} </Text>
          {item.nombre}
        </Text>
      ) : null}
    </View>
  );
}

function SelectorCatalogo({
  visible,
  titulo,
  items,
  valor,
  placeholder,
  onElegir,
  onCerrar,
}: {
  visible: boolean;
  titulo: string;
  items: { id: number; clave: string; nombre: string }[];
  valor: number | null;
  placeholder: string;
  onElegir: (id: number) => void;
  onCerrar: () => void;
}) {
  const [buscar, setBuscar] = useState('');
  const q = normalizar(buscar.trim());
  const visibles = items.filter((e) => !q || e.clave.startsWith(q) || normalizar(e.nombre).includes(q));
  const cerrar = () => {
    setBuscar('');
    onCerrar();
  };
  return (
    <Dialogo
      visible={visible}
      titulo={titulo}
      ancho={760}
      onCerrar={cerrar}
      pie={<Boton variante="secundario" texto="Cancelar" onPress={cerrar} />}
    >
      {items.length > 6 ? <Campo etiqueta="Buscar" placeholder={placeholder} value={buscar} onChangeText={setBuscar} /> : null}
      <View accessibilityRole="radiogroup" style={styles.lista}>
        {visibles.map((e) => {
          const activa = e.id === valor;
          return (
            <Pressable
              key={e.id}
              onPress={() => {
                setBuscar('');
                onElegir(e.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: activa }}
              accessibilityLabel={`${e.clave} ${e.nombre}`}
              style={({ pressed }) => [styles.opcion, activa && styles.opcionActiva, pressed && styles.opcionPresionada]}
            >
              <Text style={[styles.opcionClave, activa && styles.textoActivo]}>{e.clave}</Text>
              <Text style={styles.opcionTexto}>{e.nombre}</Text>
            </Pressable>
          );
        })}
        {visibles.length === 0 ? <Text style={styles.ayuda}>Nada coincide con «{buscar}».</Text> : null}
      </View>
    </Dialogo>
  );
}

function SelectorVarios({
  etiqueta,
  buscarEtiqueta,
  items,
  seleccionados,
  onCambiar,
  deshabilitado,
  error,
}: {
  etiqueta: string;
  buscarEtiqueta: string;
  items: ItemCatalogo[];
  seleccionados: number[];
  onCambiar: (ids: number[]) => void;
  deshabilitado?: boolean;
  error?: string;
}) {
  const [buscar, setBuscar] = useState('');
  const q = normalizar(buscar.trim());
  const elegidos = items.filter((m) => seleccionados.includes(m.id));
  const resultados = q
    ? items
        .filter((m) => !seleccionados.includes(m.id) && (normalizar(m.nombre).includes(q) || normalizar(m.clave ?? '') === q))
        .slice(0, 8)
    : [];

  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>
        {etiqueta}{' '}
        <Text style={styles.ayuda}>
          ({elegidos.length} {elegidos.length === 1 ? 'seleccionado' : 'seleccionados'})
        </Text>
      </Text>
      {elegidos.length ? (
        <View style={styles.chips}>
          {elegidos.map((m) => (
            <View key={m.id} style={styles.chip}>
              <Text style={styles.chipTexto}>{m.nombre}</Text>
              {deshabilitado ? null : (
                <Pressable
                  onPress={() => onCambiar(seleccionados.filter((s) => s !== m.id))}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${m.nombre}`}
                  style={styles.chipQuitar}
                >
                  <Ionicons name="close" size={16} color={colors.primaryPressed} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      ) : null}
      {deshabilitado ? null : (
        <View style={styles.buscador}>
          <Campo
            etiqueta={buscarEtiqueta}
            placeholder={`Escribe para buscar (${items.length})`}
            value={buscar}
            onChangeText={setBuscar}
            error={error}
          />
          {resultados.length ? (
            <View style={styles.resultados} accessibilityRole="list">
              {resultados.map((m, i) => (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    onCambiar([...seleccionados, m.id]);
                    setBuscar('');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Agregar ${m.nombre}`}
                  style={({ pressed }) => [styles.resultado, i > 0 && styles.resultadoBorde, pressed && styles.opcionPresionada]}
                >
                  <Ionicons name="add" size={16} color={colors.icon} />
                  <Text style={styles.resultadoTexto}>{m.nombre}</Text>
                </Pressable>
              ))}
            </View>
          ) : q ? (
            <Text style={styles.ayuda}>Nada coincide con «{buscar}».</Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** Quita acentos y pasa a minúsculas para buscar "tehuacan" = "Tehuacán". */
function normalizar(t: string) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function TablaBeneficiarios({
  valores,
  onCambiar,
  deshabilitado,
}: {
  valores: Beneficiarios;
  onCambiar: (b: Beneficiarios) => void;
  deshabilitado?: boolean;
}) {
  const cambiar = (clave: keyof Beneficiarios, texto: string) => {
    const n = parseInt(texto.replace(/\D/g, ''), 10);
    onCambiar({ ...valores, [clave]: Number.isFinite(n) ? n : 0 });
  };
  return (
    <View style={styles.tablaB}>
      <View style={styles.filaB}>
        <Text style={[styles.thB, styles.colSexo]}>Sexo</Text>
        {EDADES.map((e) => (
          <Text key={e} style={[styles.thB, styles.colNum]}>
            {e.replace(' a ', '–')}
          </Text>
        ))}
        <Text style={[styles.thB, styles.colTotal]}>Total</Text>
      </View>
      {FILAS_BENEFICIARIOS.map((f) => (
        <View key={f.titulo} style={[styles.filaB, styles.filaBBorde]}>
          <Text style={[styles.tdTitulo, styles.colSexo]}>{f.titulo}</Text>
          {f.claves.map((c, i) => (
            <View key={c} style={styles.colNum}>
              <TextInput
                value={String(valores[c])}
                onChangeText={(t) => cambiar(c, t)}
                keyboardType="number-pad"
                editable={!deshabilitado}
                selectTextOnFocus
                accessibilityLabel={`${f.sexo} de ${EDADES[i]} años`}
                style={[styles.inputB, deshabilitado && styles.deshabilitado]}
              />
            </View>
          ))}
          <Text style={[styles.tdTotal, styles.colTotal]}>{f.claves.reduce((t, c) => t + valores[c], 0)}</Text>
        </View>
      ))}
      <View style={[styles.filaB, styles.filaTotal]}>
        <Text style={styles.granTotalEtiqueta}>Total de NNA beneficiados</Text>
        <Text style={styles.granTotal}>{totalBeneficiarios(valores)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 20, maxWidth: 960 },
  cargando: { paddingVertical: 48 },
  encabezado: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  encabezadoTextos: { gap: 6, flexShrink: 1 },
  migas: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32, alignSelf: 'flex-start' },
  link: { color: colors.link, fontSize: 14 },
  titulo: { fontSize: 26, fontWeight: '700', color: colors.text },
  subtitulo: { fontSize: 15, color: colors.textMuted },
  pastilla: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  pastillaTexto: { fontSize: 13, fontWeight: '600' },
  tarjeta: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: 12,
    padding: 24,
    gap: 18,
  },
  tarjetaEncabezado: { gap: 4 },
  tarjetaTitulo: { fontSize: 17, fontWeight: '700', color: colors.text },
  campo: { gap: 6 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colors.label },
  ayuda: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  error: { fontSize: 12, color: '#B3261E' },
  negrita: { fontWeight: '700', color: colors.text },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
  },
  selectorError: { borderColor: '#B3261E' },
  selectorTexto: { flex: 1, fontSize: 15, color: colors.text },
  placeholder: { color: colors.placeholder },
  deshabilitado: { backgroundColor: '#F3F3F6', color: colors.textMuted },
  cajaGris: {
    padding: 12,
    borderRadius: radius.control,
    backgroundColor: '#F3F3F6',
    fontSize: 13,
    lineHeight: 20,
    color: colors.label,
  },
  areaCorta: { height: 96, paddingTop: 12, textAlignVertical: 'top' },
  areaLarga: { height: 140, paddingTop: 12, textAlignVertical: 'top' },
  numero: { maxWidth: 160 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  mitad: { flexGrow: 1, flexBasis: 220 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 999,
    backgroundColor: '#FCE4EC',
  },
  chipTexto: { fontSize: 14, fontWeight: '600', color: colors.primaryPressed, paddingRight: 8 },
  chipQuitar: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  buscador: { maxWidth: 440, gap: 0 },
  resultados: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    marginTop: 6,
    backgroundColor: colors.surface,
  },
  resultado: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14 },
  resultadoBorde: { borderTopWidth: 1, borderTopColor: '#EEEEF2' },
  resultadoTexto: { fontSize: 15, color: colors.text },
  lista: { gap: 8 },
  opcion: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: radius.control,
  },
  opcionActiva: { borderColor: colors.primary, backgroundColor: '#FCE4EC' },
  opcionPresionada: { backgroundColor: '#F3F3F6' },
  opcionClave: { minWidth: 44, fontSize: 14, fontWeight: '700', color: colors.text },
  textoActivo: { color: colors.primaryPressed },
  opcionTexto: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.label },
  tablaB: { minWidth: 0 },
  filaB: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filaBBorde: { borderTopWidth: 1, borderTopColor: '#EEEEF2', paddingVertical: 6 },
  thB: {
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  colSexo: { width: 84, textAlign: 'left' },
  colNum: { flex: 1, minWidth: 52 },
  colTotal: { width: 64, textAlign: 'right' },
  tdTitulo: { fontSize: 14, fontWeight: '600', color: colors.text },
  tdTotal: { fontSize: 15, fontWeight: '700', color: colors.text },
  inputB: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: 10,
    fontSize: 15,
    textAlign: 'right',
    color: colors.text,
    ...sinContorno,
  },
  filaTotal: { justifyContent: 'flex-end', borderTopWidth: 2, borderTopColor: '#E4E4EA', paddingTop: 12, marginTop: 4 },
  granTotalEtiqueta: { fontSize: 14, fontWeight: '600', color: colors.label, marginRight: 12 },
  granTotal: { fontSize: 22, fontWeight: '700', color: colors.primary, width: 64, textAlign: 'right' },
  barra: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E4E4EA',
    borderRadius: 12,
  },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  observacion: {
    gap: 6,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FDE2E1',
    borderWidth: 1,
    borderColor: '#F6C1BE',
  },
  observacionTitulo: { fontSize: 15, fontWeight: '700', color: '#7F1D1D' },
  observacionTexto: { fontSize: 14, lineHeight: 21, color: '#7F1D1D' },
  texto: { fontSize: 15, lineHeight: 23, color: colors.textMuted },
});
