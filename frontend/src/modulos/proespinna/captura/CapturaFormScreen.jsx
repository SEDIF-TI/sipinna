import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Alert,
  Box,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { ApiError } from '../../../comun/api/client';
import { esEditable } from '../../../comun/estatus';
import { isoADmy, nombreMes } from '../../../comun/fechas';
import CampoFecha from '../../../comun/componentes/CampoFecha';
import Cargando from '../../../comun/componentes/Cargando';
import Dialogo from '../../../comun/componentes/Dialogo';
import Encabezado from '../../../comun/componentes/Encabezado';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import Opciones from '../../../comun/componentes/Opciones';
import SelectorClave, { CajaGris } from '../../../comun/componentes/SelectorClave';
import SelectorVarios from '../../../comun/componentes/SelectorVarios';
import { useSesion } from '../../auth/AuthContext';
import { catalogoApi } from '../../catalogo/api';
import {
  BENEFICIARIOS_VACIOS,
  EDADES,
  FILAS_BENEFICIARIOS,
  mesesDelTrimestre,
  proespinnaApi,
  totalBeneficiarios,
} from '../api';
import Bloque from '../../../comun/componentes/Bloque';
import Historial from '../../../comun/componentes/Historial';
import { useAvisar } from '../../../comun/avisos/Avisos';
import useAvisoDePantalla from '../../../comun/avisos/useAvisoDePantalla';
import { claveCopia, useProtegerCaptura } from '../../../comun/hooks/useProtegerCaptura';
import { AvisoCopia, DialogoSalir } from '../../../comun/componentes/ProteccionCaptura';
import BarraAcciones from '../../../comun/componentes/BarraAcciones';
import { NavegadorCorrecciones } from '../../../comun/componentes/ObservacionSeccion';
import { MAX_COMENTARIO, ObservacionesContext, textoRespuesta, useCorreccion } from '../../../comun/observaciones';
import {
  avisoFechasFueraDelMes,
  FECHA_MAXIMA,
  FECHA_MINIMA,
  irAlPrimerError,
  mensajeFaltantes,
  recordarMes,
  mesRecordado,
  teclasRejilla,
} from '../../../comun/formulario';

/** /captura/nuevo o /captura/:id. Carga catálogos (y el registro si hay id) y luego muestra el formulario. */
export default function CapturaFormScreen() {
  const { id } = useParams(); // undefined en /captura/nuevo
  const { token, usuario } = useSesion();
  const navegar = useNavigate();
  const [datos, setDatos] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  // Id del borrador que se acaba de crear aquí mismo: al cambiar la URL a /captura/:id no hay que recargar.
  const recienCreado = useRef(null);

  useEffect(() => {
    if (id && Number(id) === recienCreado.current) return;
    let cancelado = false;
    Promise.all([
      catalogoApi.objetivos(token),
      catalogoApi.acciones(token),
      catalogoApi.municipios(token),
      catalogoApi.periodosAbiertos(token),
      // Si este catálogo falla, las asociadas se pueden escribir en "Otros".
      catalogoApi.secretarias(token).catch(() => []),
      id ? proespinnaApi.obtener(token, Number(id)) : null,
    ])
      .then(([objetivos, acciones, municipios, periodos, secretarias, registro]) => {
        if (!cancelado) setDatos({ catalogos: { objetivos, acciones, municipios, periodos, secretarias }, registro });
      })
      .catch((e) => !cancelado && setErrorCarga(e.message));
    return () => {
      cancelado = true;
    };
  }, [id, token]);

  const avisar = useAvisar();
  // Al terminar se regresa al Inicio (ahí están los registros); el mensaje sale como gota.
  // Con mensaje = se guardó o envió: sale sin preguntar. Sin mensaje (Cancelar) pregunta si hay cambios.
  const volver = (mensaje) => {
    if (mensaje) avisar(mensaje);
    navegar('/', mensaje ? { state: { sinConfirmar: true } } : undefined);
  };

  if (errorCarga) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Alert severity="error">{errorCarga}</Alert>
        <Button variant="outlined" onClick={() => volver()}>
          Volver a mis registros
        </Button>
      </Stack>
    );
  }
  if (!datos) return <Cargando />;
  return (
    <Formulario
      key={datos.registro?.id ?? 'nuevo'}
      registro={datos.registro}
      catalogos={datos.catalogos}
      secretaria={usuario.secretaria ?? ''}
      cuenta={usuario.id ?? usuario.username}
      onVolver={volver}
      onCreado={(r) => {
        recienCreado.current = r.id;
        // replace: cambia la URL sin agregar otra entrada al historial del navegador.
        navegar(`/captura/${r.id}`, { replace: true, state: { sinConfirmar: true } });
      }}
    />
  );
}

function Formulario({ registro: inicial, catalogos, secretaria, cuenta, onVolver, onCreado }) {
  const { token } = useSesion();
  const [registro, setRegistro] = useState(inicial);
  const editable = !registro || esEditable(registro.estatus);

  // Un estado por campo, con el valor guardado o vacío si es nuevo.
  const [periodoId, setPeriodoId] = useState(inicial?.periodo.id ?? catalogos.periodos[0]?.id ?? null);
  // Registro nuevo: el mes que esta cuenta usó la última vez en ese periodo (se capturan varios seguidos).
  const [mes, setMes] = useState(() => {
    if (inicial) return inicial.mesReportado ?? null;
    const p = catalogos.periodos[0];
    return p ? mesRecordado(cuenta, p.id, mesesDelTrimestre(p.trimestre)) : null;
  });
  const [objetivoId, setObjetivoId] = useState(
    () =>
      inicial?.objetivo?.id ??
      catalogos.objetivos.find((o) => o.estrategias.some((e) => e.id === inicial?.estrategia.id))?.id ??
      null,
  );
  const [estrategiaId, setEstrategiaId] = useState(inicial?.estrategia.id ?? null);
  const [accionId, setAccionId] = useState(inicial?.accionPuntualId ?? null);
  const [asociadaIds, setAsociadaIds] = useState(inicial?.asociadas.map((a) => a.id) ?? []);
  const [otrasAsociadas, setOtrasAsociadas] = useState(inicial?.otrasAsociadas ?? '');
  const [nombreActividad, setNombreActividad] = useState(inicial?.nombreActividad ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [numeroActividades, setNumeroActividades] = useState(String(inicial?.numeroActividades ?? 1));
  const [cobertura, setCobertura] = useState(inicial?.cobertura ?? 'ESTATAL');
  const [municipioIds, setMunicipioIds] = useState(inicial?.municipios.map((m) => m.id) ?? []);
  const [fechaInicio, setFechaInicio] = useState(inicial?.fechaInicio ?? '');
  const [fechaConclusion, setFechaConclusion] = useState(inicial?.fechaConclusion ?? '');
  const [beneficiarios, setBeneficiarios] = useState(inicial?.beneficiarios ?? BENEFICIARIOS_VACIOS);
  const [comentarios, setComentarios] = useState(inicial?.comentarios ?? '');

  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardado, setGuardado] = useState(null);
  const [guardando, setGuardando] = useState(null); // 'borrador' | 'envio' | null
  const [confirmarEnvio, setConfirmarEnvio] = useState(false);
  const [historial, setHistorial] = useState(null);
  const esReenvio = registro?.estatus === 'OBSERVADO';
  const registroId = registro?.id;

  // Observaciones por punto que dejó el administrador (si lo regresó): pastilla «Ver observación» en cada
  // punto observado y aviso en la barra de botones.
  const textoObservacion = esReenvio ? (registro.observacion ?? '') : '';
  const { contexto: corrigiendo } = useCorreccion({
    activo: esReenvio && editable,
    texto: textoObservacion,
    historial,
    clave: `sipinna.atendidas.${cuenta}.proespinna.${registroId}`,
  });

  // Todo lo que se captura, en un objeto: sirve para saber si hay cambios y para la copia local.
  const valores = useMemo(
    () => ({
      periodoId,
      mes,
      objetivoId,
      estrategiaId,
      accionId,
      asociadaIds,
      otrasAsociadas,
      nombreActividad,
      descripcion,
      numeroActividades,
      cobertura,
      municipioIds,
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios,
    }),
    [
      periodoId,
      mes,
      objetivoId,
      estrategiaId,
      accionId,
      asociadaIds,
      otrasAsociadas,
      nombreActividad,
      descripcion,
      numeroActividades,
      cobertura,
      municipioIds,
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios,
    ],
  );
  // Lo último que confirmó el servidor (al abrir = lo que llegó; luego, lo que se guardó).
  const [guardados, setGuardados] = useState(valores);
  const { copia, descartarCopia, blocker } = useProtegerCaptura({
    clave: claveCopia(cuenta, 'proespinna', registroId),
    valores,
    guardados,
    activo: editable,
  });
  const recuperar = () => {
    const v = copia.valores;
    setPeriodoId(v.periodoId);
    setMes(v.mes);
    setObjetivoId(v.objetivoId);
    setEstrategiaId(v.estrategiaId);
    setAccionId(v.accionId);
    setAsociadaIds(v.asociadaIds);
    setOtrasAsociadas(v.otrasAsociadas);
    setNombreActividad(v.nombreActividad);
    setDescripcion(v.descripcion);
    setNumeroActividades(v.numeroActividades);
    setCobertura(v.cobertura);
    setMunicipioIds(v.municipioIds);
    setFechaInicio(v.fechaInicio);
    setFechaConclusion(v.fechaConclusion);
    setBeneficiarios(v.beneficiarios);
    setComentarios(v.comentarios);
    descartarCopia();
  };

  // Historial de estatus (se vuelve a pedir cuando el registro nuevo recibe su id).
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
  const sinPeriodo = editable && !periodos.some((p) => p.abierto || p.viaProrroga);
  const prorroga = periodos.find((p) => p.viaProrroga);

  // Avisos al entrar (antes eran letreros fijos). Los importantes salen en cada visita.
  useAvisoDePantalla(
    !editable &&
      'Este registro ya se envió y no se puede modificar. Solo se edita si el administrador lo regresa con observaciones.',
    {
      clave: 'captura:enviado',
    },
  );
  useAvisoDePantalla(
    prorroga &&
      `Tienes prórroga para capturar ${prorroga.etiqueta} hasta el ${isoADmy(prorroga.prorrogaHasta)}, aunque el trimestre esté cerrado.`,
    { tipo: 'exito', importante: true },
  );
  useAvisoDePantalla(sinPeriodo && 'No hay ningún periodo de captura abierto, así que no se puede guardar ni enviar.', {
    tipo: 'advertencia',
    importante: true,
  });
  // Comentario sin puntos (registros regresados antes de las observaciones por punto): se muestra completo.
  useAvisoDePantalla(
    esReenvio &&
      !corrigiendo &&
      `El administrador pidió correcciones: ${registro.observacion ? `«${registro.observacion}» ` : ''}Corrige el registro y vuelve a enviarlo a revisión.`,
    { tipo: 'advertencia', importante: true },
  );
  const periodo = periodos.find((p) => p.id === periodoId) ?? null;
  const meses = periodo ? mesesDelTrimestre(periodo.trimestre) : [];
  const objetivo = catalogos.objetivos.find((o) => o.id === objetivoId) ?? null;
  const estrategias = objetivo?.estrategias ?? [];
  const estrategia = estrategias.find((e) => e.id === estrategiaId) ?? null;
  const acciones = catalogos.acciones.filter((a) => a.estrategiaId === estrategiaId);
  const accion = acciones.find((a) => a.id === accionId) ?? null;
  // Registro anterior al catálogo: la acción era texto libre y hay que elegirla.
  const accionAnterior = inicial && !inicial.accionPuntualId ? inicial.accionPuntual : null;
  // La responsable no puede ser su propia asociada (el backend lo valida por id).
  const dependencias = catalogos.secretarias.filter((s) => s.nombre !== secretaria);
  const total = totalBeneficiarios(beneficiarios);

  // Al cambiar un nivel se limpia lo que ya no le pertenece.
  const cambiarPeriodo = (nuevo) => {
    setPeriodoId(nuevo);
    const p = periodos.find((x) => x.id === nuevo);
    if (mes && p && !mesesDelTrimestre(p.trimestre).includes(mes)) setMes(null);
  };
  const cambiarObjetivo = (nuevo) => {
    setObjetivoId(nuevo);
    if (!catalogos.objetivos.find((o) => o.id === nuevo)?.estrategias.some((e) => e.id === estrategiaId)) {
      setEstrategiaId(null);
      setAccionId(null);
    }
  };
  const cambiarEstrategia = (nueva) => {
    setEstrategiaId(nueva);
    if (!catalogos.acciones.some((a) => a.id === accionId && a.estrategiaId === nueva)) setAccionId(null);
  };

  /** Revisa lo mismo que el backend (para avisar antes de enviar). Regresa el JSON listo o null. */
  const validar = (paraEnviar) => {
    const e = {};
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
    if (!fechaInicio) e.fechaInicio = 'Elige la fecha de inicio.';
    if (!fechaConclusion) e.fechaConclusion = 'Elige la fecha de conclusión.';
    if (fechaInicio && fechaConclusion && fechaConclusion < fechaInicio)
      e.fechaConclusion = 'No puede ser antes de la fecha de inicio.';
    if (paraEnviar && total === 0)
      e.beneficiarios = 'Registra al menos una niña, niño o adolescente beneficiado antes de enviar.';
    setErrores(e);
    if (Object.keys(e).length) {
      setErrorGeneral(mensajeFaltantes(e));
      irAlPrimerError();
      return null;
    }
    setErrorGeneral(null);
    return {
      periodoId,
      mesReportado: mes,
      estrategiaId,
      accionPuntualId: accionId,
      asociadaIds,
      otrasAsociadas: otrasAsociadas.trim() || null,
      nombreActividad: nombreActividad.trim(),
      descripcion: descripcion.trim(),
      numeroActividades: actividades,
      cobertura,
      municipioIds: cobertura === 'MUNICIPAL' ? municipioIds : [],
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios: comentarios.trim() || null,
    };
  };

  // Crear (POST) la primera vez; editar (PUT) después.
  const persistir = async (cuerpo) => {
    const r = registro
      ? await proespinnaApi.editar(token, registro.id, cuerpo)
      : await proespinnaApi.crear(token, cuerpo);
    setRegistro(r);
    setGuardados(valores); // ya no hay cambios pendientes: se borra la copia local
    recordarMes(cuenta, periodoId, mes);
    if (!registro) onCreado(r); // el borrador nuevo ya tiene id: se pone en la URL
    return r;
  };

  const mostrarError = (e) => {
    if (e instanceof ApiError && e.detalles) {
      setErrores(e.detalles); // errores por campo que manda Spring (@Valid)
      setErrorGeneral(mensajeFaltantes(e.detalles));
      irAlPrimerError();
    } else {
      setErrorGeneral(e.message);
    }
  };

  const guardarBorrador = async () => {
    const cuerpo = validar(false);
    if (!cuerpo) return;
    setGuardando('borrador');
    try {
      await persistir(cuerpo);
      setGuardado(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      mostrarError(e);
    } finally {
      setGuardando(null);
    }
  };

  const respondidas = corrigiendo ? corrigiendo.orden.filter((n) => corrigiendo.respuestas[n]?.length).length : 0;

  const enviar = async () => {
    const cuerpo = validar(true);
    if (!cuerpo) {
      setConfirmarEnvio(false);
      return;
    }
    // Lo que la capturista contestó a cada observación (si lo regresaron y escribió algo).
    const respuesta = textoRespuesta(corrigiendo);
    if (respuesta.length > MAX_COMENTARIO) {
      setConfirmarEnvio(false);
      setErrorGeneral(`Tus respuestas pasan de ${MAX_COMENTARIO} caracteres (${respuesta.length}). Acórtalas.`);
      return;
    }
    setGuardando('envio');
    try {
      const r = await persistir(cuerpo);
      await proespinnaApi.enviar(token, r.id, respuesta || undefined);
      onVolver(`Se ${esReenvio ? 'reenvió' : 'envió'} «${r.nombreActividad}» a revisión.`);
    } catch (e) {
      setConfirmarEnvio(false);
      mostrarError(e);
      setGuardando(null);
    }
  };

  return (
    <ObservacionesContext.Provider value={corrigiendo}>
      <Encabezado
        volver={{ texto: 'Inicio', a: '/' }}
        titulo={registro ? 'Registro PROESPINNA' : 'Nuevo registro PROESPINNA'}
        subtitulo={`${secretaria}${editable ? ' · Los campos con * son obligatorios.' : ''}`}
        accion={registro ? <ChipEstatus estatus={registro.estatus} /> : null}
      />

      <AvisoCopia copia={copia} onRecuperar={recuperar} onDescartar={descartarCopia} />

      <Bloque titulo="1. Periodo">
        <Opciones
          etiqueta="Periodo *"
          valor={periodoId}
          onCambiar={cambiarPeriodo}
          deshabilitado={!editable}
          error={errores.periodoId}
          ayuda="Solo aparecen los trimestres abiertos."
          vacio="No hay trimestres abiertos."
          opciones={periodos.map((p) => ({ valor: p.id, texto: p.etiqueta }))}
        />
        <Opciones
          etiqueta="Mes que reportas *"
          valor={mes}
          onCambiar={setMes}
          deshabilitado={!editable}
          error={errores.mesReportado}
          ayuda="Mes del trimestre en que se hicieron las actividades."
          vacio="Elige primero el periodo."
          opciones={meses.map((m) => ({ valor: m, texto: nombreMes(m) }))}
        />
      </Bloque>

      <Bloque
        titulo="2. Objetivo, estrategia y acción puntual"
        subtitulo="Del Programa Estatal de Protección de NNA (PROESPINNA)"
      >
        <Opciones
          etiqueta="Objetivo prioritario *"
          valor={objetivoId}
          onCambiar={cambiarObjetivo}
          deshabilitado={!editable}
          error={errores.objetivo}
          opciones={catalogos.objetivos.map((o) => ({ valor: o.id, texto: `${o.clave}. ${o.nombre}` }))}
        />
        {objetivo ? <CajaGris>{objetivo.descripcion}</CajaGris> : null}
        <SelectorClave
          etiqueta="Estrategia *"
          items={estrategias}
          valor={estrategia}
          onCambiar={cambiarEstrategia}
          deshabilitado={!editable || !objetivo}
          placeholder={objetivo ? 'Clave o palabra, ej. 1.2 o nutrición' : 'Elige primero el objetivo'}
          error={errores.estrategiaId}
        />
        <SelectorClave
          etiqueta="Acción puntual *"
          items={acciones}
          valor={accion}
          onCambiar={setAccionId}
          deshabilitado={!editable || !estrategia}
          placeholder={estrategia ? 'Clave o palabra, ej. 1.2.3 o vacunación' : 'Elige primero la estrategia'}
          error={errores.accionPuntualId}
        />
        {accionAnterior && !accionId ? (
          <Alert severity="info">
            Este registro se capturó antes del catálogo de acciones puntuales. Se escribió: «{accionAnterior}». Elige la
            acción del catálogo que le corresponde.
          </Alert>
        ) : null}
      </Bloque>

      <Bloque titulo="3. Acción realizada">
        <TextField
          label="Nombre del programa o actividad"
          required
          placeholder="ej. Jornada de vacunación escolar"
          value={nombreActividad}
          onChange={(e) => setNombreActividad(e.target.value)}
          disabled={!editable}
          error={!!errores.nombreActividad}
          helperText={errores.nombreActividad}
          slotProps={{ htmlInput: { maxLength: 255 } }}
        />
        <TextField
          label="Descripción"
          required
          multiline
          minRows={4}
          placeholder="Describe qué se hizo, cómo y con quién."
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          disabled={!editable}
          error={!!errores.descripcion}
          helperText={errores.descripcion ?? `${descripcion.length} / 4000`}
          slotProps={{ htmlInput: { maxLength: 4000 } }}
        />
        <TextField
          label="Número de actividades"
          required
          value={numeroActividades}
          onChange={(e) => setNumeroActividades(e.target.value.replace(/\D/g, ''))}
          disabled={!editable}
          error={!!errores.numeroActividades}
          helperText={
            errores.numeroActividades ?? 'Jornadas, talleres, campañas, cursos, pláticas o foros realizados en el mes.'
          }
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
          sx={{ maxWidth: 260 }}
        />
      </Bloque>

      <Bloque
        titulo="4. Dependencias asociadas"
        subtitulo="Quiénes colaboraron con tu secretaría. Si nadie, déjalo vacío (No aplica)."
      >
        <SelectorVarios
          etiqueta="Dependencias del catálogo"
          items={dependencias}
          seleccionados={asociadaIds}
          onCambiar={setAsociadaIds}
          deshabilitado={!editable}
          error={errores.asociadaIds}
        />
        <TextField
          label="Otros"
          placeholder="Organizaciones, empresas o municipios que no están en la lista"
          value={otrasAsociadas}
          onChange={(e) => setOtrasAsociadas(e.target.value)}
          disabled={!editable}
          error={!!errores.otrasAsociadas}
          helperText={errores.otrasAsociadas ?? 'Opcional. Sepáralos con punto y coma.'}
          slotProps={{ htmlInput: { maxLength: 255 } }}
        />
      </Bloque>

      <Bloque titulo="5. Cobertura y fechas">
        <Opciones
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
            items={catalogos.municipios}
            seleccionados={municipioIds}
            onCambiar={setMunicipioIds}
            deshabilitado={!editable}
            error={errores.municipioIds}
          />
        ) : null}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <CampoFecha
            etiqueta="Fecha de inicio *"
            valor={fechaInicio}
            onCambiar={setFechaInicio}
            minima={FECHA_MINIMA}
            maxima={fechaConclusion || FECHA_MAXIMA}
            deshabilitado={!editable}
            error={errores.fechaInicio}
          />
          <CampoFecha
            etiqueta="Fecha de conclusión *"
            valor={fechaConclusion}
            onCambiar={setFechaConclusion}
            minima={fechaInicio || FECHA_MINIMA}
            maxima={FECHA_MAXIMA}
            deshabilitado={!editable}
            error={errores.fechaConclusion}
            ayuda="No puede ser antes de la fecha de inicio."
          />
        </Stack>
        {editable && avisoFechasFueraDelMes(fechaInicio, fechaConclusion, periodo?.anio, mes) ? (
          <Alert severity="warning">{avisoFechasFueraDelMes(fechaInicio, fechaConclusion, periodo?.anio, mes)}</Alert>
        ) : null}
      </Bloque>

      <Bloque titulo="6. Población beneficiada *" subtitulo="Número de niñas, niños y adolescentes por sexo y edad">
        <TablaBeneficiarios valores={beneficiarios} onCambiar={setBeneficiarios} deshabilitado={!editable} />
        {errores.beneficiarios ? (
          <Alert severity="error" data-error tabIndex={-1}>
            {errores.beneficiarios}
          </Alert>
        ) : null}
        <Typography variant="body2" color="text.secondary">
          Para enviar el registro debe haber al menos una niña, niño o adolescente beneficiado. El borrador se puede
          guardar en ceros.
        </Typography>
      </Bloque>

      <Bloque titulo="7. Comentarios">
        <TextField
          label="Comentarios"
          multiline
          minRows={3}
          placeholder="Opcional: cualquier dato que ayude a revisar el registro."
          value={comentarios}
          onChange={(e) => setComentarios(e.target.value)}
          disabled={!editable}
          error={!!errores.comentarios}
          helperText={errores.comentarios}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />
      </Bloque>

      {registro ? (
        <Bloque titulo="Historial">{historial ? <Historial items={historial} /> : <Cargando alto={60} />}</Bloque>
      ) : null}

      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}

      <BarraAcciones
        estado={guardado ? `Guardado a las ${guardado}` : ''}
        extra={corrigiendo?.general ? <NavegadorCorrecciones /> : null}
        editable={editable}
        onVolver={() => onVolver()}
        guardando={guardando}
        deshabilitado={sinPeriodo}
        onGuardar={guardarBorrador}
        onEnviar={() => validar(true) && setConfirmarEnvio(true)}
        textoEnviar={esReenvio ? 'Reenviar a revisión' : 'Enviar a revisión'}
      />

      <DialogoSalir blocker={blocker} onDescartar={descartarCopia} />

      <Dialogo
        abierto={confirmarEnvio}
        titulo={esReenvio ? '¿Reenviar a revisión?' : '¿Enviar a revisión?'}
        ancho="xs"
        onCerrar={() => setConfirmarEnvio(false)}
        acciones={
          <>
            <Button onClick={() => setConfirmarEnvio(false)}>Seguir editando</Button>
            <Button variant="contained" loading={guardando === 'envio'} onClick={enviar}>
              Enviar
            </Button>
          </>
        }
      >
        <Typography>
          Ya no podrás editarlo, a menos que el administrador te lo regrese con observaciones. Total de NNA
          beneficiados: <b>{total}</b>.
        </Typography>
        {respondidas ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Se enviarán tus respuestas a {respondidas === 1 ? '1 observación' : `${respondidas} observaciones`}.
          </Typography>
        ) : null}
      </Dialogo>
    </ObservacionesContext.Provider>
  );
}

/** Tabla de captura: mujeres y hombres por rango de edad. */
function TablaBeneficiarios({ valores, onCambiar, deshabilitado }) {
  const cambiar = (clave, texto) => {
    const n = parseInt(texto.replace(/\D/g, ''), 10);
    onCambiar({ ...valores, [clave]: Number.isFinite(n) ? n : 0 });
  };
  return (
    <Box sx={{ overflowX: 'auto' }} data-rejilla data-enter="derecha">
      <Table size="small" sx={{ minWidth: 560 }}>
        <TableHead>
          <TableRow>
            <TableCell>Sexo</TableCell>
            {EDADES.map((e) => (
              <TableCell key={e} align="center">
                {e.replace(' a ', '–')} años
              </TableCell>
            ))}
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {FILAS_BENEFICIARIOS.map((f, r) => (
            <TableRow key={f.titulo}>
              <TableCell sx={{ fontWeight: 600 }}>{f.titulo}</TableCell>
              {f.claves.map((c, i) => (
                <TableCell key={c} sx={{ px: 0.75 }}>
                  <TextField
                    size="small"
                    value={String(valores[c])}
                    onChange={(e) => cambiar(c, e.target.value)}
                    onFocus={(e) => e.target.select()}
                    disabled={deshabilitado}
                    slotProps={{
                      htmlInput: {
                        onKeyDown: teclasRejilla,
                        'data-r': r,
                        'data-c': i,
                        maxLength: 6,
                        inputMode: 'numeric',
                        'aria-label': `${f.sexo} de ${EDADES[i]} años`,
                        style: { textAlign: 'right' },
                      },
                    }}
                  />
                </TableCell>
              ))}
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {f.claves.reduce((t, c) => t + valores[c], 0)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end', alignItems: 'baseline', mt: 1.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Total de NNA beneficiados
        </Typography>
        <Typography sx={{ fontSize: 26, fontWeight: 700, color: 'primary.main' }}>
          {totalBeneficiarios(valores)}
        </Typography>
      </Stack>
    </Box>
  );
}
