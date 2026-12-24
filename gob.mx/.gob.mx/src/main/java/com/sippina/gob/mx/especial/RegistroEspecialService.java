package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.catalogo.MunicipioRepository;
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
import com.sippina.gob.mx.proespinna.RegistroProespinnaFiltros;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Captura del formato del Programa Especial NNA.
 * Mismas reglas que PROESPINNA (periodo abierto, mes dentro del trimestre, catálogo válido,
 * aislamiento por secretaría), con estrategia → línea de acción, poblaciones y edades de 0 a 17.
 */
@Service
public class RegistroEspecialService {

    static final int EDADES = 18; // 0 a 17 años

    private final RegistroEspecialRepository registroRepository;
    private final UsuarioRepository usuarioRepository;
    private final EstrategiaEspecialRepository estrategiaRepository;
    private final LineaAccionEspecialRepository lineaRepository;
    private final MunicipioRepository municipioRepository;
    private final SecretariaRepository secretariaRepository;
    private final PeriodoService periodoService;
    private final ProrrogaService prorrogaService;
    private final HistorialEspecialService historialService;
    private final AuditoriaService auditoriaService;

    public RegistroEspecialService(RegistroEspecialRepository registroRepository,
                                   UsuarioRepository usuarioRepository,
                                   EstrategiaEspecialRepository estrategiaRepository,
                                   LineaAccionEspecialRepository lineaRepository,
                                   MunicipioRepository municipioRepository,
                                   SecretariaRepository secretariaRepository,
                                   PeriodoService periodoService,
                                   ProrrogaService prorrogaService,
                                   HistorialEspecialService historialService,
                                   AuditoriaService auditoriaService) {
        this.registroRepository = registroRepository;
        this.usuarioRepository = usuarioRepository;
        this.estrategiaRepository = estrategiaRepository;
        this.lineaRepository = lineaRepository;
        this.municipioRepository = municipioRepository;
        this.secretariaRepository = secretariaRepository;
        this.periodoService = periodoService;
        this.prorrogaService = prorrogaService;
        this.historialService = historialService;
        this.auditoriaService = auditoriaService;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<RegistroEspecialResponse> misRegistros(String username, Long periodoId, String estatus,
                                                                 Long estrategiaId, String texto, Pageable pageable) {
        Secretaria s = secretariaDe(usuario(username));
        var filtro = RegistroEspecialFiltros.de(s.getId(), periodoId, RegistroProespinnaFiltros.estatus(estatus),
                estrategiaId, false, texto);
        return PaginaResponse.de(
                registroRepository.findAll(filtro, Paginacion.validar(pageable, RegistroEspecialFiltros.ORDEN_PERMITIDO)),
                this::aRespuesta);
    }

    @Transactional(readOnly = true)
    public RegistroEspecialResponse obtener(Long id, String username) {
        return aRespuesta(buscarPropio(id, usuario(username)));
    }

    @Transactional(readOnly = true)
    public List<HistorialItem> historial(Long id, String username) {
        return historialService.de(buscarPropio(id, usuario(username)).getId());
    }

    @Transactional
    public RegistroEspecialResponse crear(RegistroEspecialRequest datos, String username) {
        Usuario u = usuario(username);
        RegistroEspecial r = new RegistroEspecial();
        r.setSecretaria(secretariaDe(u));
        r.setCreadoPor(u);
        aplicar(r, datos);
        r = registroRepository.save(r);
        historialService.registrar(r, null, EstatusRegistro.BORRADOR, "Registro creado", u);
        auditoriaService.registrar(username, "REGISTRO_CREADO", "ESPECIAL #" + r.getId());
        return aRespuesta(r);
    }

    @Transactional
    public RegistroEspecialResponse editar(Long id, RegistroEspecialRequest datos, String username) {
        RegistroEspecial r = buscarPropio(id, usuario(username));
        exigirEditable(r);
        aplicar(r, datos);
        auditoriaService.registrar(username, "REGISTRO_EDITADO", "ESPECIAL #" + r.getId());
        return aRespuesta(r);
    }

    @Transactional
    public void eliminar(Long id, String username) {
        RegistroEspecial r = buscarPropio(id, usuario(username));
        if (r.getEstatus() != EstatusRegistro.BORRADOR) {
            throw NegocioException.invalido("Solo se pueden eliminar registros en borrador");
        }
        historialService.borrarDe(r.getId());
        registroRepository.delete(r); // los beneficiarios por edad se borran solos (@ElementCollection)
        auditoriaService.registrar(username, "REGISTRO_ELIMINADO", "ESPECIAL #" + id);
    }

    @Transactional
    public RegistroEspecialResponse enviar(Long id, String username) {
        return enviar(id, username, null);
    }

    @Transactional
    public RegistroEspecialResponse enviar(Long id, String username, EnvioRequest datos) {
        Usuario u = usuario(username);
        RegistroEspecial r = buscarPropio(id, u);
        exigirEditable(r);
        EstatusRegistro anterior = r.getEstatus();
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
                "ESPECIAL #" + r.getId());
        return aRespuesta(r);
    }

    // ---------- reglas ----------

    /**
     * Copia el formulario al registro. Sirve para borradores a medias: solo el nombre es obligatorio;
     * lo que venga se valida (catálogo, mes dentro del trimestre, fechas en orden).
     * PUT reemplaza el formulario completo: un campo que no se manda queda vacío.
     */
    private void aplicar(RegistroEspecial r, RegistroEspecialRequest d) {
        PeriodoCaptura periodo = d.periodoId() == null && r.getPeriodo() != null
                ? r.getPeriodo() : periodoService.buscarOAbierto(d.periodoId());
        boolean correccionMismoPeriodo = r.getEstatus() == EstatusRegistro.OBSERVADO
                && r.getPeriodo() != null && Objects.equals(r.getPeriodo().getId(), periodo.getId());
        if (!periodo.isAbierto() && !correccionMismoPeriodo
                && !prorrogaService.vigente(periodo.getId(),
                        r.getSecretaria() == null ? null : r.getSecretaria().getId(), LocalDate.now())) {
            throw NegocioException.invalido("El periodo de captura está cerrado");
        }
        LineaAccionEspecial linea = d.lineaAccionId() == null ? null
                : lineaRepository.findById(d.lineaAccionId())
                        .filter(LineaAccionEspecial::isActivo)
                        .orElseThrow(() -> NegocioException.invalido("La línea de acción no existe"));
        // Si eligió la línea pero no la estrategia, la estrategia es la de la línea
        EstrategiaEspecial estrategia = d.estrategiaId() == null ? (linea == null ? null : linea.getEstrategia())
                : estrategiaRepository.findById(d.estrategiaId())
                        .filter(EstrategiaEspecial::isActivo)
                        .orElseThrow(() -> NegocioException.invalido("La estrategia no existe"));
        if (linea != null && !linea.getEstrategia().getId().equals(estrategia.getId())) {
            throw NegocioException.invalido("La línea de acción " + linea.getClave()
                    + " no pertenece a la estrategia " + estrategia.getClave());
        }
        if (d.mesReportado() != null) {
            int primerMes = (periodo.getTrimestre() - 1) * 3 + 1;
            if (d.mesReportado() < primerMes || d.mesReportado() > primerMes + 2) {
                throw NegocioException.invalido("El mes reportado no pertenece al " + PeriodoService.etiqueta(periodo));
            }
        }
        if (d.fechaInicio() != null && d.fechaConclusion() != null && d.fechaConclusion().isBefore(d.fechaInicio())) {
            throw NegocioException.invalido("La fecha de conclusión no puede ser anterior a la de inicio");
        }

        Cobertura cobertura = d.cobertura() == null ? null : Cobertura.valueOf(d.cobertura());
        Set<Municipio> municipios = new HashSet<>();
        // Los municipios solo aplican si la cobertura no es estatal; que haya al menos uno se exige al enviar
        if (cobertura != Cobertura.ESTATAL && d.municipioIds() != null && !d.municipioIds().isEmpty()) {
            List<Long> ids = d.municipioIds();
            municipios.addAll(municipioRepository.findAllById(ids));
            if (municipios.size() != new HashSet<>(ids).size()) {
                throw NegocioException.invalido("Alguno de los municipios no existe");
            }
        }

        r.setPeriodo(periodo);
        r.setMesReportado(d.mesReportado());
        r.setEstrategia(estrategia);
        r.setLineaAccionCatalogo(linea);
        r.setLineaAccion(linea == null ? null : linea.getClave() + " " + linea.getDescripcion());
        aplicarAsociadas(r, d.asociadaIds(), d.otrasAsociadas());
        r.setNombreActividad(d.nombreActividad().trim());
        r.setDescripcion(vacioANull(d.descripcion()));
        r.setCobertura(cobertura);
        r.getMunicipios().clear();
        r.getMunicipios().addAll(municipios);
        r.setPoblacionObjetivo(vacioANull(d.poblacionObjetivo()));
        r.setPoblacionPotencial(d.poblacionPotencial());
        r.setPoblacionAtendida(d.poblacionAtendida());
        r.setFechaInicio(d.fechaInicio());
        r.setFechaConclusion(d.fechaConclusion());

        // Solo se guardan las combinaciones sexo-edad con al menos 1 beneficiario; sin beneficiarios = todo 0
        r.getBeneficiarios().clear();
        int total = 0;
        if (d.beneficiarios() != null) {
            for (int edad = 0; edad < EDADES; edad++) {
                total += agregar(r, Sexo.MUJER, edad, d.beneficiarios().mujeres().get(edad));
                total += agregar(r, Sexo.HOMBRE, edad, d.beneficiarios().hombres().get(edad));
            }
        }
        r.setTotalNna(total);
        r.setComentarios(vacioANull(d.comentarios()));
    }

    /**
     * Antes de ENVIAR: todo lo que el formato oficial pide debe estar capturado.
     * Si falta algo responde 400 con la lista completa en "detalles" y el registro sigue en borrador.
     * (Paquete-privado para poder probarlo.)
     */
    static void validarCompleto(RegistroEspecial r) {
        new Faltantes()
                .si(r.getMesReportado() == null, "mesReportado", "El mes reportado es obligatorio")
                .si(r.getEstrategia() == null, "estrategiaId", "La estrategia es obligatoria")
                .si(r.getLineaAccionCatalogo() == null, "lineaAccionId", "La línea de acción es obligatoria")
                .si(Faltantes.vacio(r.getDescripcion()), "descripcion", "La descripción es obligatoria")
                .si(r.getCobertura() == null, "cobertura", "La cobertura es obligatoria")
                .si(r.getCobertura() == Cobertura.MUNICIPAL && r.getMunicipios().isEmpty(), "municipioIds",
                        "Si la cobertura es municipal, selecciona al menos un municipio")
                .si(Faltantes.vacio(r.getPoblacionObjetivo()), "poblacionObjetivo", "La población objetivo es obligatoria")
                .si(r.getPoblacionAtendida() == null, "poblacionAtendida", "La población atendida es obligatoria")
                .si(r.getFechaInicio() == null, "fechaInicio", "La fecha de inicio es obligatoria")
                .si(r.getFechaConclusion() == null, "fechaConclusion", "La fecha de conclusión es obligatoria")
                .si(r.getTotalNna() == 0, "beneficiarios",
                        "Registra al menos una niña, niño o adolescente beneficiado")
                .lanzarSiHay();
    }

    private static int agregar(RegistroEspecial r, Sexo sexo, int edad, int cantidad) {
        if (cantidad > 0) {
            r.getBeneficiarios().add(new BeneficiarioEdad(sexo, edad, cantidad));
        }
        return cantidad;
    }

    private void aplicarAsociadas(RegistroEspecial r, List<Long> asociadaIds, String otras) {
        List<Long> ids = asociadaIds == null ? List.of() : asociadaIds.stream().distinct().toList();
        List<Secretaria> encontradas = secretariaRepository.findAllById(ids);
        if (encontradas.size() != ids.size()) {
            throw NegocioException.invalido("Alguna de las instancias asociadas no existe");
        }
        if (encontradas.stream().anyMatch(s -> s.getId().equals(r.getSecretaria().getId()))) {
            throw NegocioException.invalido("La instancia asociada debe ser distinta a la responsable");
        }
        encontradas.stream().filter(s -> !s.participaEn(Programa.ESPECIAL)).findFirst().ifPresent(s -> {
            throw NegocioException.invalido(s.getNombre() + " no participa en " + Programa.ESPECIAL.nombre()
                    + ": si colaboró, agrégala en \"Otros\"");
        });
        r.getAsociadas().clear();
        r.getAsociadas().addAll(encontradas);
        r.setOtrasAsociadas(vacioANull(otras));
        List<String> nombres = new ArrayList<>(encontradas.stream()
                .sorted(Comparator.comparing(Secretaria::getNombre)).map(Secretaria::getNombre).toList());
        if (r.getOtrasAsociadas() != null) nombres.add(r.getOtrasAsociadas());
        String texto = nombres.isEmpty() ? null : String.join("; ", nombres);
        r.setDependenciaAsociada(texto != null && texto.length() > 255 ? texto.substring(0, 252) + "..." : texto);
    }

    private void exigirEditable(RegistroEspecial r) {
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
        if (!u.getSecretaria().participaEn(Programa.ESPECIAL)) {
            throw NegocioException.prohibido(u.getSecretaria().getNombre() + " no participa en " + Programa.ESPECIAL.nombre());
        }
        return u.getSecretaria();
    }

    private RegistroEspecial buscarPropio(Long id, Usuario u) {
        Secretaria s = secretariaDe(u);
        return registroRepository.findById(id)
                .filter(r -> r.getSecretaria().getId().equals(s.getId()))
                .orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"));
    }

    private static String vacioANull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    /** También lo usa SeguimientoEspecialService. Reconstruye las 2 listas de 18 edades. */
    RegistroEspecialResponse aRespuesta(RegistroEspecial r) {
        Integer[] mujeres = new Integer[EDADES];
        Integer[] hombres = new Integer[EDADES];
        Arrays.fill(mujeres, 0);
        Arrays.fill(hombres, 0);
        for (BeneficiarioEdad b : r.getBeneficiarios()) {
            (b.getSexo() == Sexo.MUJER ? mujeres : hombres)[b.getEdad()] = b.getCantidad();
        }
        int totalMujeres = Arrays.stream(mujeres).mapToInt(Integer::intValue).sum();
        int totalHombres = Arrays.stream(hombres).mapToInt(Integer::intValue).sum();
        UltimaObservacion obs = historialService.ultimaObservacion(r);
        return new RegistroEspecialResponse(
                r.getId(),
                r.getEstatus().name(),
                new ItemCatalogo(r.getSecretaria().getId(), r.getSecretaria().getSiglas(), r.getSecretaria().getNombre()),
                PeriodoService.aRespuesta(r.getPeriodo()),
                r.getMesReportado(),
                r.getEstrategia() == null ? null
                        : new ItemCatalogo(r.getEstrategia().getId(), r.getEstrategia().getClave(), r.getEstrategia().getNombre()),
                r.getLineaAccionCatalogo() == null ? null : r.getLineaAccionCatalogo().getId(),
                r.getLineaAccion(),
                r.getDependenciaAsociada(),
                r.getAsociadas().stream().sorted(Comparator.comparing(Secretaria::getNombre))
                        .map(s -> new ItemCatalogo(s.getId(), s.getSiglas(), s.getNombre())).toList(),
                r.getOtrasAsociadas(),
                r.getNombreActividad(),
                r.getDescripcion(),
                r.getCobertura() == null ? null : r.getCobertura().name(),
                r.getMunicipios().stream().sorted(Comparator.comparing(Municipio::getNombre))
                        .map(m -> new ItemCatalogo(m.getId(), m.getClave(), m.getNombre())).toList(),
                r.getPoblacionObjetivo(),
                r.getPoblacionPotencial(),
                r.getPoblacionAtendida(),
                r.getFechaInicio(),
                r.getFechaConclusion(),
                new BeneficiariosEdadDto(List.of(mujeres), List.of(hombres)),
                totalMujeres,
                totalHombres,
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
