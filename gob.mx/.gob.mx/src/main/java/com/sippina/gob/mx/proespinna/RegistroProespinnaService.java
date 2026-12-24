package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.catalogo.AccionPuntual;
import com.sippina.gob.mx.catalogo.AccionPuntualRepository;
import com.sippina.gob.mx.catalogo.Estrategia;
import com.sippina.gob.mx.catalogo.EstrategiaRepository;
import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.catalogo.MunicipioRepository;
import com.sippina.gob.mx.catalogo.Objetivo;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.EnvioRequest;
import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.HistorialItem;
import com.sippina.gob.mx.comun.ItemCatalogo;
import com.sippina.gob.mx.comun.UltimaObservacion;
import com.sippina.gob.mx.comun.Faltantes;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.Paginacion;
import com.sippina.gob.mx.periodo.PeriodoCaptura;
import com.sippina.gob.mx.periodo.PeriodoService;
import com.sippina.gob.mx.periodo.ProrrogaService;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.ArrayList;
import java.util.Objects;

/**
 * Captura del formato PROESPINNA.
 * Cada usuario trabaja solo con los registros de SU secretaría.
 */
@Service
public class RegistroProespinnaService {

    private static final String PROGRAMA = "PROESPINNA";

    private final RegistroProespinnaRepository registroRepository;
    private final UsuarioRepository usuarioRepository;
    private final EstrategiaRepository estrategiaRepository;
    private final MunicipioRepository municipioRepository;
    private final PeriodoService periodoService;
    private final ProrrogaService prorrogaService;
    private final AuditoriaService auditoriaService;
    private final HistorialRegistroService historialService;
    private final AccionPuntualRepository accionPuntualRepository;
    private final SecretariaRepository secretariaRepository;

    public RegistroProespinnaService(RegistroProespinnaRepository registroRepository,
                                     UsuarioRepository usuarioRepository,
                                     EstrategiaRepository estrategiaRepository,
                                     MunicipioRepository municipioRepository,
                                     PeriodoService periodoService,
                                     ProrrogaService prorrogaService,
                                     AuditoriaService auditoriaService,
                                     HistorialRegistroService historialService,
                                     AccionPuntualRepository accionPuntualRepository,
                                     SecretariaRepository secretariaRepository) {
        this.registroRepository = registroRepository;
        this.usuarioRepository = usuarioRepository;
        this.estrategiaRepository = estrategiaRepository;
        this.municipioRepository = municipioRepository;
        this.periodoService = periodoService;
        this.prorrogaService = prorrogaService;
        this.auditoriaService = auditoriaService;
        this.historialService = historialService;
        this.accionPuntualRepository = accionPuntualRepository;
        this.secretariaRepository = secretariaRepository;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<RegistroProespinnaResponse> misRegistros(String username, Long periodoId, String estatus,
                                                                   String texto, Pageable pageable) {
        Secretaria secretaria = secretariaDe(usuario(username));
        // La secretaría sale del token, nunca de la URL: así nadie ve registros de otra dependencia
        var filtro = RegistroProespinnaFiltros.de(secretaria.getId(), periodoId,
                RegistroProespinnaFiltros.estatus(estatus), false, texto);
        return PaginaResponse.de(
                registroRepository.findAll(filtro, Paginacion.validar(pageable, RegistroProespinnaFiltros.ORDEN_PERMITIDO)),
                this::aRespuesta);
    }

    @Transactional(readOnly = true)
    public RegistroProespinnaResponse obtener(Long id, String username) {
        return aRespuesta(buscarPropio(id, usuario(username)));
    }

    /** Historial de estatus de un registro de mi secretaría. */
    @Transactional(readOnly = true)
    public List<HistorialItem> historial(Long id, String username) {
        RegistroProespinna r = buscarPropio(id, usuario(username));
        return historialService.de(r.getId());
    }

    @Transactional
    public RegistroProespinnaResponse crear(RegistroProespinnaRequest datos, String username) {
        Usuario u = usuario(username);
        RegistroProespinna r = new RegistroProespinna();
        r.setSecretaria(secretariaDe(u));
        r.setCreadoPor(u);
        aplicar(r, datos);
        r = registroRepository.save(r);
        historialService.registrar(r, null, EstatusRegistro.BORRADOR, "Registro creado", u);
        auditoriaService.registrar(username, "REGISTRO_CREADO", "PROESPINNA #" + r.getId());
        return aRespuesta(r);
    }

    @Transactional
    public RegistroProespinnaResponse editar(Long id, RegistroProespinnaRequest datos, String username) {
        RegistroProespinna r = buscarPropio(id, usuario(username));
        exigirEditable(r);
        aplicar(r, datos);
        auditoriaService.registrar(username, "REGISTRO_EDITADO", "PROESPINNA #" + r.getId());
        return aRespuesta(r);
    }

    @Transactional
    public void eliminar(Long id, String username) {
        RegistroProespinna r = buscarPropio(id, usuario(username));
        if (r.getEstatus() != EstatusRegistro.BORRADOR) {
            throw NegocioException.invalido("Solo se pueden eliminar registros en borrador");
        }
        historialService.borrarDe(r.getId());
        registroRepository.delete(r);
        auditoriaService.registrar(username, "REGISTRO_ELIMINADO", "PROESPINNA #" + id);
    }

    @Transactional
    public RegistroProespinnaResponse enviar(Long id, String username) {
        return enviar(id, username, null);
    }

    @Transactional
    public RegistroProespinnaResponse enviar(Long id, String username, EnvioRequest datos) {
        Usuario u = usuario(username);
        RegistroProespinna r = buscarPropio(id, u);
        exigirEditable(r);
        EstatusRegistro anterior = r.getEstatus();
        // Una corrección pedida por la Ejecutiva se puede reenviar aunque el trimestre ya esté cerrado
        if (anterior == EstatusRegistro.BORRADOR && !r.getPeriodo().isAbierto()
                && !prorrogaService.vigente(r.getPeriodo().getId(),
                        r.getSecretaria() == null ? null : r.getSecretaria().getId(), LocalDate.now())) {
            throw NegocioException.invalido("El periodo de captura está cerrado");
        }
        validarCompleto(r);
        r.setEstatus(EstatusRegistro.ENVIADO);
        r.setFechaEnvio(LocalDateTime.now());
        historialService.registrar(r, anterior, EstatusRegistro.ENVIADO, EnvioRequest.comentarioDe(anterior, datos), u);
        auditoriaService.registrar(username, anterior == EstatusRegistro.OBSERVADO ? "REGISTRO_REENVIADO" : "REGISTRO_ENVIADO",
                "PROESPINNA #" + r.getId());
        return aRespuesta(r);
    }

    // ---------- reglas ----------

    /**
     * Copia los datos del formulario al registro. Sirve para borradores a medias: solo el nombre es
     * obligatorio; lo que venga se valida (que exista en el catálogo, mes dentro del trimestre, fechas en orden).
     * PUT reemplaza el formulario completo: un campo que no se manda queda vacío.
     */
    private void aplicar(RegistroProespinna r, RegistroProespinnaRequest d) {
        // Sin periodo: se queda el que ya tenía (al editar) o se usa el trimestre abierto (al crear)
        PeriodoCaptura periodo = d.periodoId() == null && r.getPeriodo() != null
                ? r.getPeriodo() : periodoService.buscarOAbierto(d.periodoId());
        // Al corregir un registro OBSERVADO se permite su mismo periodo aunque ya esté cerrado
        boolean correccionMismoPeriodo = r.getEstatus() == EstatusRegistro.OBSERVADO
                && r.getPeriodo() != null && Objects.equals(r.getPeriodo().getId(), periodo.getId());
        if (!periodo.isAbierto() && !correccionMismoPeriodo
                && !prorrogaService.vigente(periodo.getId(),
                        r.getSecretaria() == null ? null : r.getSecretaria().getId(), LocalDate.now())) {
            throw NegocioException.invalido("El periodo de captura está cerrado");
        }
        AccionPuntual accion = d.accionPuntualId() == null ? null
                : accionPuntualRepository.findById(d.accionPuntualId())
                        .filter(AccionPuntual::isActivo)
                        .orElseThrow(() -> NegocioException.invalido("La acción puntual no existe"));
        // Si eligió la acción pero no la estrategia, la estrategia es la de la acción
        Estrategia estrategia = d.estrategiaId() == null ? (accion == null ? null : accion.getEstrategia())
                : estrategiaRepository.findById(d.estrategiaId())
                        .filter(e -> PROGRAMA.equals(e.getPrograma()) && e.isActivo())
                        .orElseThrow(() -> NegocioException.invalido("La estrategia no existe"));
        if (accion != null && !accion.getEstrategia().getId().equals(estrategia.getId())) {
            throw NegocioException.invalido("La acción puntual " + accion.getClave()
                    + " no pertenece a la estrategia " + estrategia.getClave());
        }
        if (d.mesReportado() != null) {
            validarMesEnTrimestre(d.mesReportado(), periodo);
        }
        if (d.fechaInicio() != null && d.fechaConclusion() != null && d.fechaConclusion().isBefore(d.fechaInicio())) {
            throw NegocioException.invalido("La fecha de conclusión no puede ser anterior a la de inicio");
        }

        Cobertura cobertura = d.cobertura() == null ? null : Cobertura.valueOf(d.cobertura());
        HashSet<Municipio> municipios = new HashSet<>();
        // Los municipios solo aplican si la cobertura no es estatal; que haya al menos uno se exige al enviar
        if (cobertura != Cobertura.ESTATAL && d.municipioIds() != null && !d.municipioIds().isEmpty()) {
            List<Long> ids = d.municipioIds();
            municipios.addAll(municipioRepository.findAllById(ids));
            if (municipios.size() != new HashSet<>(ids).size()) {
                throw NegocioException.invalido("Alguno de los municipios no existe");
            }
        }

        r.setPeriodo(periodo);
        r.setEstrategia(estrategia);
        aplicarAsociadas(r, d);
        r.setAccionPuntualCatalogo(accion);
        r.setAccionPuntual(accion == null ? null : accion.getClave() + " " + accion.getDescripcion());
        r.setMesReportado(d.mesReportado());
        if (d.numeroActividades() != null) {
            r.setNumeroActividades(d.numeroActividades());
        }
        r.setNombreActividad(d.nombreActividad().trim());
        r.setDescripcion(vacioANull(d.descripcion()));
        r.setCobertura(cobertura);
        r.getMunicipios().clear();
        r.getMunicipios().addAll(municipios);
        r.setFechaInicio(d.fechaInicio());
        r.setFechaConclusion(d.fechaConclusion());

        // Población: lo que no se mande cuenta como 0
        BeneficiariosDto b = d.beneficiarios();
        BeneficiariosProespinna e = r.getBeneficiarios();
        e.setNinas0a5(b == null ? 0 : n(b.ninas0a5()));
        e.setNinas6a8(b == null ? 0 : n(b.ninas6a8()));
        e.setNinas9a11(b == null ? 0 : n(b.ninas9a11()));
        e.setAdolescentesMujeres12a14(b == null ? 0 : n(b.adolescentesMujeres12a14()));
        e.setAdolescentesMujeres15a17(b == null ? 0 : n(b.adolescentesMujeres15a17()));
        e.setNinos0a5(b == null ? 0 : n(b.ninos0a5()));
        e.setNinos6a8(b == null ? 0 : n(b.ninos6a8()));
        e.setNinos9a11(b == null ? 0 : n(b.ninos9a11()));
        e.setAdolescentesHombres12a14(b == null ? 0 : n(b.adolescentesHombres12a14()));
        e.setAdolescentesHombres15a17(b == null ? 0 : n(b.adolescentesHombres15a17()));
        r.setTotalNna(e.total());

        r.setComentarios(vacioANull(d.comentarios()));
    }

    /**
     * Antes de ENVIAR: todo lo que el formato oficial pide debe estar capturado.
     * Si falta algo responde 400 con la lista completa en "detalles" y el registro sigue en borrador.
     * (Paquete-privado para poder probarlo.)
     */
    static void validarCompleto(RegistroProespinna r) {
        boolean sinAccion = r.getAccionPuntualCatalogo() == null && Faltantes.vacio(r.getAccionPuntual());
        new Faltantes()
                .si(r.getMesReportado() == null, "mesReportado", "El mes reportado es obligatorio")
                .si(r.getEstrategia() == null, "estrategiaId", "La estrategia es obligatoria")
                .si(sinAccion, "accionPuntualId", "La acción puntual es obligatoria")
                .si(Faltantes.vacio(r.getDescripcion()), "descripcion", "La descripción es obligatoria")
                .si(r.getCobertura() == null, "cobertura", "La cobertura es obligatoria")
                .si(r.getCobertura() == Cobertura.MUNICIPAL && r.getMunicipios().isEmpty(), "municipioIds",
                        "Si la cobertura es municipal, selecciona al menos un municipio")
                .si(r.getFechaInicio() == null, "fechaInicio", "La fecha de inicio es obligatoria")
                .si(r.getFechaConclusion() == null, "fechaConclusion", "La fecha de conclusión es obligatoria")
                .si(r.getTotalNna() == 0, "beneficiarios",
                        "Registra al menos una niña, niño o adolescente beneficiado")
                .lanzarSiHay();
    }

    private static int n(Integer valor) {
        return valor == null ? 0 : valor;
    }

    /** El mes debe caer dentro del trimestre: T1 = 1-3, T2 = 4-6, T3 = 7-9, T4 = 10-12. */
    private static void validarMesEnTrimestre(int mes, PeriodoCaptura periodo) {
        int primero = (periodo.getTrimestre() - 1) * 3 + 1;
        if (mes < primero || mes > primero + 2) {
            throw NegocioException.invalido("El mes reportado no pertenece al " + PeriodoService.etiqueta(periodo));
        }
    }

    /** Asociadas del catálogo (distintas a la responsable) + "Otros" en texto libre. */
    private void aplicarAsociadas(RegistroProespinna r, RegistroProespinnaRequest d) {
        List<Long> ids = d.asociadaIds() == null ? List.of() : d.asociadaIds().stream().distinct().toList();
        List<Secretaria> encontradas = secretariaRepository.findAllById(ids);
        if (encontradas.size() != ids.size()) {
            throw NegocioException.invalido("Alguna de las dependencias asociadas no existe");
        }
        if (encontradas.stream().anyMatch(s -> s.getId().equals(r.getSecretaria().getId()))) {
            throw NegocioException.invalido("La dependencia asociada debe ser distinta a la responsable");
        }
        encontradas.stream().filter(s -> !s.participaEn(Programa.PROESPINNA)).findFirst().ifPresent(s -> {
            throw NegocioException.invalido(s.getNombre() + " no participa en " + Programa.PROESPINNA.nombre()
                    + ": si colaboró, agrégala en \"Otros\"");
        });
        r.getAsociadas().clear();
        r.getAsociadas().addAll(encontradas);
        r.setOtrasAsociadas(vacioANull(d.otrasAsociadas()));

        List<String> nombres = new ArrayList<>(encontradas.stream()
                .sorted(Comparator.comparing(Secretaria::getNombre)).map(Secretaria::getNombre).toList());
        if (r.getOtrasAsociadas() != null) nombres.add(r.getOtrasAsociadas());
        String texto = nombres.isEmpty() ? null : String.join("; ", nombres);
        r.setDependenciaAsociada(texto != null && texto.length() > 255 ? texto.substring(0, 252) + "..." : texto);
    }

    private void exigirEditable(RegistroProespinna r) {
        if (!r.getEstatus().esEditable()) {
            throw NegocioException.invalido("El registro ya fue enviado y no se puede modificar");
        }
    }

    private Usuario usuario(String username) {
        return usuarioRepository.findByCorreoOrUsername(username, username)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));
    }

    /**
     * Punto único por el que pasa TODA operación del capturista: exige que su dependencia
     * participe en este programa (lista oficial del formato 2026).
     */
    private Secretaria secretariaDe(Usuario u) {
        if (u.getSecretaria() == null) {
            throw NegocioException.invalido("Tu cuenta no tiene una secretaría asignada para capturar");
        }
        if (!u.getSecretaria().participaEn(Programa.PROESPINNA)) {
            throw NegocioException.prohibido(u.getSecretaria().getNombre() + " no participa en " + Programa.PROESPINNA.nombre());
        }
        return u.getSecretaria();
    }

    /** Un registro de otra secretaría se trata como inexistente (404) para no revelar que existe. */
    private RegistroProespinna buscarPropio(Long id, Usuario u) {
        Secretaria s = secretariaDe(u);
        return registroRepository.findById(id)
                .filter(r -> r.getSecretaria().getId().equals(s.getId()))
                .orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"));
    }

    private static String vacioANull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    /** También lo usa SeguimientoService para no repetir el mapeo. */
    RegistroProespinnaResponse aRespuesta(RegistroProespinna r) {
        BeneficiariosProespinna b = r.getBeneficiarios();
        Objetivo objetivo = r.getEstrategia() == null ? null : r.getEstrategia().getObjetivo();
        List<ItemCatalogo> asociadas = r.getAsociadas().stream()
                .sorted(Comparator.comparing(Secretaria::getNombre))
                .map(s -> new ItemCatalogo(s.getId(), s.getSiglas(), s.getNombre()))
                .toList();
        List<ItemCatalogo> municipios = r.getMunicipios().stream()
                .sorted(Comparator.comparing(Municipio::getNombre))
                .map(m -> new ItemCatalogo(m.getId(), m.getClave(), m.getNombre()))
                .toList();
        UltimaObservacion obs = historialService.ultimaObservacion(r);
        return new RegistroProespinnaResponse(
                r.getId(),
                r.getEstatus().name(),
                new ItemCatalogo(r.getSecretaria().getId(), r.getSecretaria().getSiglas(), r.getSecretaria().getNombre()),
                PeriodoService.aRespuesta(r.getPeriodo()),
                r.getMesReportado(),
                objetivo == null ? null : new ItemCatalogo(objetivo.getId(), objetivo.getClave(), objetivo.getNombre()),
                r.getEstrategia() == null ? null
                        : new ItemCatalogo(r.getEstrategia().getId(), r.getEstrategia().getClave(), r.getEstrategia().getDescripcion()),
                r.getAccionPuntualCatalogo() == null ? null : r.getAccionPuntualCatalogo().getId(),
                r.getAccionPuntual(),
                r.getDependenciaAsociada(),
                asociadas,
                r.getOtrasAsociadas(),
                r.getNombreActividad(),
                r.getDescripcion(),
                r.getNumeroActividades(),
                r.getCobertura() == null ? null : r.getCobertura().name(),
                municipios,
                r.getFechaInicio(),
                r.getFechaConclusion(),
                new BeneficiariosDto(b.getNinas0a5(), b.getNinas6a8(), b.getNinas9a11(),
                        b.getAdolescentesMujeres12a14(), b.getAdolescentesMujeres15a17(),
                        b.getNinos0a5(), b.getNinos6a8(), b.getNinos9a11(),
                        b.getAdolescentesHombres12a14(), b.getAdolescentesHombres15a17()),
                r.getTotalNna(),
                r.getComentarios(),
                r.getCreadoPor().getUsername(),
                r.getFechaCreacion(),
                r.getFechaActualizacion(),
                r.getFechaEnvio(),
                r.getEstatus() == EstatusRegistro.OBSERVADO && obs != null ? obs.comentario() : null,
                obs == null ? null : obs.usuario(),
                obs == null ? null : obs.fecha());
    }
}
