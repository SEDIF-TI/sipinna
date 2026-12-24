import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { ApiError } from '../../../comun/api/client';
import { esEditable } from '../../../comun/estatus';
import { isoADmy, nombreMes } from '../../../comun/fechas';
import Bloque from '../../../comun/componentes/Bloque';
import CampoFecha from '../../../comun/componentes/CampoFecha';
import Cargando from '../../../comun/componentes/Cargando';
import Dialogo from '../../../comun/componentes/Dialogo';
import Encabezado from '../../../comun/componentes/Encabezado';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import Historial from '../../../comun/componentes/Historial';
import Opciones from '../../../comun/componentes/Opciones';
import SelectorClave from '../../../comun/componentes/SelectorClave';
import SelectorVarios from '../../../comun/componentes/SelectorVarios';
import { useSesion } from '../../auth/AuthContext';
import { catalogoApi } from '../../catalogo/api';
import { mesesDelTrimestre } from '../../proespinna/api';
import { beneficiariosVacios, especialApi, totalEdades } from '../api';
import TablaEdades from '../TablaEdades';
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
  mesRecordado,
  recordarMes,
} from '../../../comun/formulario';

/** /captura/especial/nuevo o /captura/especial/:id */
export default function CapturaEspecialFormScreen() {
  const { id } = useParams();
  const { token, usuario } = useSesion();
  const navegar = useNavigate();
  const [datos, setDatos] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  const recienCreado = useRef(null);

  useEffect(() => {
    if (id && Number(id) === recienCreado.current) return;
    let cancelado = false;
    Promise.all([
      especialApi.estrategias(token),
      catalogoApi.municipios(token),
      catalogoApi.periodosAbiertos(token),
      catalogoApi.secretarias(token).catch(() => []),
      id ? especialApi.obtener(token, Number(id)) : null,
    ])
      .then(([estrategias, municipios, periodos, secretarias, registro]) => {
        if (!cancelado) setDatos({ catalogos: { estrategias, municipios, periodos, secretarias }, registro });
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
        navegar(`/captura/especial/${r.id}`, { replace: true, state: { sinConfirmar: true } });
      }}
    />
  );
}

function Formulario({ registro: inicial, catalogos, secretaria, cuenta, onVolver, onCreado }) {
  const { token } = useSesion();
  const [registro, setRegistro] = useState(inicial);
  const editable = !registro || esEditable(registro.estatus);

  const [periodoId, setPeriodoId] = useState(inicial?.periodo.id ?? catalogos.periodos[0]?.id ?? null);
  // Registro nuevo: el mes que esta cuenta usó la última vez en ese periodo (se capturan varios seguidos).
  const [mes, setMes] = useState(() => {
    if (inicial) return inicial.mesReportado ?? null;
    const p = catalogos.periodos[0];
    return p ? mesRecordado(cuenta, p.id, mesesDelTrimestre(p.trimestre)) : null;
  });
  const [estrategiaId, setEstrategiaId] = useState(inicial?.estrategia.id ?? null);
  const [lineaId, setLineaId] = useState(inicial?.lineaAccionId ?? null);
  const [asociadaIds, setAsociadaIds] = useState(inicial?.asociadas.map((a) => a.id) ?? []);
  const [otrasAsociadas, setOtrasAsociadas] = useState(inicial?.otrasAsociadas ?? '');
  const [nombreActividad, setNombreActividad] = useState(inicial?.nombreActividad ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [cobertura, setCobertura] = useState(inicial?.cobertura ?? 'ESTATAL');
  const [municipioIds, setMunicipioIds] = useState(inicial?.municipios.map((m) => m.id) ?? []);
  const [poblacionObjetivo, setPoblacionObjetivo] = useState(inicial?.poblacionObjetivo ?? '');
  // null en el backend = "No disponible"
  const [sinPotencial, setSinPotencial] = useState(inicial ? inicial.poblacionPotencial == null : false);
  const [poblacionPotencial, setPoblacionPotencial] = useState(
    inicial?.poblacionPotencial != null ? String(inicial.poblacionPotencial) : '',
  );
  const [poblacionAtendida, setPoblacionAtendida] = useState(inicial ? String(inicial.poblacionAtendida) : '');
  const [fechaInicio, setFechaInicio] = useState(inicial?.fechaInicio ?? '');
  const [fechaConclusion, setFechaConclusion] = useState(inicial?.fechaConclusion ?? '');
  const [beneficiarios, setBeneficiarios] = useState(inicial?.beneficiarios ?? beneficiariosVacios());
  const [comentarios, setComentarios] = useState(inicial?.comentarios ?? '');

  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardado, setGuardado] = useState(null);
  const [guardando, setGuardando] = useState(null);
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
    clave: `sipinna.atendidas.${cuenta}.especial.${registroId}`,
  });

  // Todo lo que se captura, en un objeto: sirve para saber si hay cambios y para la copia local.
  const valores = useMemo(
    () => ({
      periodoId,
      mes,
      estrategiaId,
      lineaId,
      asociadaIds,
      otrasAsociadas,
      nombreActividad,
      descripcion,
      cobertura,
      municipioIds,
      poblacionObjetivo,
      sinPotencial,
      poblacionPotencial,
      poblacionAtendida,
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios,
    }),
    [
      periodoId,
      mes,
      estrategiaId,
      lineaId,
      asociadaIds,
      otrasAsociadas,
      nombreActividad,
      descripcion,
      cobertura,
      municipioIds,
      poblacionObjetivo,
      sinPotencial,
      poblacionPotencial,
      poblacionAtendida,
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios,
    ],
  );
  // Lo último que confirmó el servidor (al abrir = lo que llegó; luego, lo que se guardó).
  const [guardados, setGuardados] = useState(valores);
  const { copia, descartarCopia, blocker } = useProtegerCaptura({
    clave: claveCopia(cuenta, 'especial', registroId),
    valores,
    guardados,
    activo: editable,
  });
  const recuperar = () => {
    const v = copia.valores;
    setPeriodoId(v.periodoId);
    setMes(v.mes);
    setEstrategiaId(v.estrategiaId);
    setLineaId(v.lineaId);
    setAsociadaIds(v.asociadaIds);
    setOtrasAsociadas(v.otrasAsociadas);
    setNombreActividad(v.nombreActividad);
    setDescripcion(v.descripcion);
    setCobertura(v.cobertura);
    setMunicipioIds(v.municipioIds);
    setPoblacionObjetivo(v.poblacionObjetivo);
    setSinPotencial(v.sinPotencial);
    setPoblacionPotencial(v.poblacionPotencial);
    setPoblacionAtendida(v.poblacionAtendida);
    setFechaInicio(v.fechaInicio);
    setFechaConclusion(v.fechaConclusion);
    setBeneficiarios(v.beneficiarios);
    setComentarios(v.comentarios);
    descartarCopia();
  };

  useEffect(() => {
    if (!registroId) return;
    let cancelado = false;
    especialApi
      .historial(token, registroId)
      .then((h) => !cancelado && setHistorial(h))
      .catch(() => !cancelado && setHistorial([]));
    return () => {
      cancelado = true;
    };
  }, [registroId, token]);

  const periodos = useMemo(() => {
    const lista = [...catalogos.periodos];
    if (inicial && !lista.some((p) => p.id === inicial.periodo.id)) lista.push(inicial.periodo);
    return lista;
  }, [catalogos.periodos, inicial]);

  const sinPeriodo = editable && !periodos.some((p) => p.abierto || p.viaProrroga);
  const prorroga = periodos.find((p) => p.viaProrroga);

  // Avisos al entrar (antes eran letreros fijos). Los importantes salen en cada visita.
  useAvisoDePantalla(
    !editable && 'Este registro ya se envió y no se puede modificar. Solo se edita si lo regresan con observaciones.',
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
  const estrategia = catalogos.estrategias.find((e) => e.id === estrategiaId) ?? null;
  const lineas = estrategia?.lineas ?? [];
  const linea = lineas.find((l) => l.id === lineaId) ?? null;
  const instancias = catalogos.secretarias.filter((s) => s.nombre !== secretaria);
  const total = totalEdades(beneficiarios);
  const atendida = Number(poblacionAtendida);

  const cambiarPeriodo = (nuevo) => {
    setPeriodoId(nuevo);
    const p = periodos.find((x) => x.id === nuevo);
    if (mes && p && !mesesDelTrimestre(p.trimestre).includes(mes)) setMes(null);
  };
  // La línea de acción debe pertenecer a la estrategia (el backend lo valida).
  const cambiarEstrategia = (nueva) => {
    setEstrategiaId(nueva);
    if (!catalogos.estrategias.find((e) => e.id === nueva)?.lineas.some((l) => l.id === lineaId)) setLineaId(null);
  };

  const entero = (t) => t.replace(/\D/g, '');

  const validar = (paraEnviar) => {
    const e = {};
    if (!periodoId) e.periodoId = 'Elige el periodo.';
    if (!mes) e.mesReportado = 'Elige el mes que reportas.';
    if (!estrategiaId) e.estrategiaId = 'Elige la estrategia.';
    if (!lineaId) e.lineaAccionId = 'Elige la línea de acción.';
    if (!nombreActividad.trim()) e.nombreActividad = 'Escribe el nombre del programa o actividad.';
    if (!descripcion.trim()) e.descripcion = 'Escribe la descripción.';
    if (cobertura === 'MUNICIPAL' && municipioIds.length === 0) e.municipioIds = 'Selecciona al menos un municipio.';
    if (!poblacionObjetivo.trim()) e.poblacionObjetivo = 'Describe a quién va dirigida la acción.';
    if (!sinPotencial && poblacionPotencial === '') e.poblacionPotencial = 'Escribe la cifra o marca «No disponible».';
    if (poblacionAtendida === '') e.poblacionAtendida = 'Escribe cuántas personas se atendieron.';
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
    // Mismos nombres que RegistroEspecialRequest.java
    return {
      periodoId,
      mesReportado: mes,
      estrategiaId,
      lineaAccionId: lineaId,
      asociadaIds,
      otrasAsociadas: otrasAsociadas.trim() || null,
      nombreActividad: nombreActividad.trim(),
      descripcion: descripcion.trim(),
      cobertura,
      municipioIds: cobertura === 'MUNICIPAL' ? municipioIds : [],
      poblacionObjetivo: poblacionObjetivo.trim(),
      poblacionPotencial: sinPotencial ? null : Number(poblacionPotencial),
      poblacionAtendida: atendida,
      fechaInicio,
      fechaConclusion,
      beneficiarios,
      comentarios: comentarios.trim() || null,
    };
  };

  const persistir = async (cuerpo) => {
    const r = registro ? await especialApi.editar(token, registro.id, cuerpo) : await especialApi.crear(token, cuerpo);
    setRegistro(r);
    setGuardados(valores); // ya no hay cambios pendientes: se borra la copia local
    recordarMes(cuenta, periodoId, mes);
    if (!registro) onCreado(r);
    return r;
  };

  const mostrarError = (e) => {
    if (e instanceof ApiError && e.detalles) {
      setErrores(e.detalles);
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
      await especialApi.enviar(token, r.id, respuesta || undefined);
      onVolver(`Se ${esReenvio ? 'reenvió' : 'envió'} «${r.nombreActividad}» a revisión.`);
    } catch (e) {
      setConfirmarEnvio(false);
      mostrarError(e);
      setGuardando(null);
    }
  };

  // Ayuda visual: la población atendida puede incluir adultos, pero no debería ser menor que los NNA.
  const avisoPoblacion = poblacionAtendida !== '' && total > atendida;

  return (
    <ObservacionesContext.Provider value={corrigiendo}>
      <Encabezado
        volver={{ texto: 'Inicio', a: '/' }}
        titulo={registro ? 'Registro · Programa Especial NNA' : 'Nuevo registro · Programa Especial NNA'}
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
          vacio="No hay trimestres abiertos."
          opciones={periodos.map((p) => ({ valor: p.id, texto: p.etiqueta }))}
        />
        <Opciones
          etiqueta="Mes que reportas *"
          valor={mes}
          onCambiar={setMes}
          deshabilitado={!editable}
          error={errores.mesReportado}
          vacio="Elige primero el periodo."
          opciones={meses.map((m) => ({ valor: m, texto: nombreMes(m) }))}
        />
      </Bloque>

      <Bloque
        titulo="2. Estrategia y línea de acción"
        subtitulo="Del Programa Especial de Protección de Niñas, Niños y Adolescentes"
      >
        <Opciones
          etiqueta="Estrategia *"
          valor={estrategiaId}
          onCambiar={cambiarEstrategia}
          deshabilitado={!editable}
          error={errores.estrategiaId}
          opciones={catalogos.estrategias.map((e) => ({ valor: e.id, texto: `${e.clave}. ${e.nombre}` }))}
        />
        <SelectorClave
          etiqueta="Línea de acción *"
          items={lineas}
          valor={linea}
          onCambiar={setLineaId}
          deshabilitado={!editable || !estrategia}
          placeholder={estrategia ? 'Clave o palabra' : 'Elige primero la estrategia'}
          error={errores.lineaAccionId}
        />
        {linea?.responsables ? (
          <Typography variant="body2" color="text.secondary">
            Instancias responsables de esta línea: <b>{linea.responsables}</b>
          </Typography>
        ) : null}
      </Bloque>

      <Bloque titulo="3. Programa o actividad">
        <TextField
          label="Nombre del programa o actividad"
          required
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
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          disabled={!editable}
          error={!!errores.descripcion}
          helperText={errores.descripcion ?? `${descripcion.length} / 4000`}
          slotProps={{ htmlInput: { maxLength: 4000 } }}
        />
      </Bloque>

      <Bloque
        titulo="4. Instancias asociadas"
        subtitulo="Quiénes colaboraron con tu secretaría. Si nadie, déjalo vacío (No aplica)."
      >
        <SelectorVarios
          etiqueta="Instancias del catálogo"
          items={instancias}
          seleccionados={asociadaIds}
          onCambiar={setAsociadaIds}
          deshabilitado={!editable}
          error={errores.asociadaIds}
        />
        <TextField
          label="Otras"
          value={otrasAsociadas}
          onChange={(e) => setOtrasAsociadas(e.target.value)}
          disabled={!editable}
          error={!!errores.otrasAsociadas}
          helperText={errores.otrasAsociadas ?? 'Opcional. Sepáralas con punto y coma.'}
          slotProps={{ htmlInput: { maxLength: 255 } }}
        />
      </Bloque>

      <Bloque titulo="5. Cobertura y fechas">
        <Opciones
          etiqueta="Cobertura *"
          valor={cobertura}
          onCambiar={setCobertura}
          deshabilitado={!editable}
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

      <Bloque titulo="6. Población">
        <TextField
          label="Población objetivo"
          required
          placeholder="ej. Niñas y niños de 6 a 11 años de escuelas públicas"
          value={poblacionObjetivo}
          onChange={(e) => setPoblacionObjetivo(e.target.value)}
          disabled={!editable}
          error={!!errores.poblacionObjetivo}
          helperText={errores.poblacionObjetivo ?? 'A quién va dirigida la acción.'}
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'flex-start' } }}>
          <Stack sx={{ flex: 1 }}>
            <TextField
              label="Población potencial"
              required={!sinPotencial}
              value={sinPotencial ? '' : poblacionPotencial}
              onChange={(e) => setPoblacionPotencial(entero(e.target.value))}
              disabled={!editable || sinPotencial}
              error={!!errores.poblacionPotencial}
              helperText={errores.poblacionPotencial ?? 'Cuántas personas podrían recibir la acción.'}
              slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 9 } }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={sinPotencial}
                  onChange={(e) => setSinPotencial(e.target.checked)}
                  disabled={!editable}
                />
              }
              label="No disponible"
            />
          </Stack>
          <TextField
            label="Población atendida"
            required
            value={poblacionAtendida}
            onChange={(e) => setPoblacionAtendida(entero(e.target.value))}
            disabled={!editable}
            error={!!errores.poblacionAtendida}
            helperText={errores.poblacionAtendida ?? 'Personas atendidas; puede incluir madres, padres o docentes.'}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 9 } }}
            sx={{ flex: 1 }}
          />
        </Stack>
      </Bloque>

      <Bloque
        titulo="7. NNA beneficiados por edad *"
        subtitulo="Número de niñas, niños y adolescentes por sexo y edad exacta"
      >
        <TablaEdades valores={beneficiarios} onCambiar={setBeneficiarios} deshabilitado={!editable} />
        {errores.beneficiarios ? (
          <Alert severity="error" data-error tabIndex={-1}>
            {errores.beneficiarios}
          </Alert>
        ) : null}
        {avisoPoblacion ? (
          <Alert severity="warning">
            El total de NNA ({total}) es mayor que la población atendida ({atendida}). Revisa las cifras antes de
            enviar.
          </Alert>
        ) : null}
      </Bloque>

      <Bloque titulo="8. Comentarios">
        <TextField
          label="Comentarios"
          multiline
          minRows={3}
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
          Ya no podrás editarlo, a menos que te lo regresen con observaciones. Total de NNA beneficiados: <b>{total}</b>
          .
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
