package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.Paginacion;
import com.sippina.gob.mx.comun.ResumenSeguimientoResponse;
import com.sippina.gob.mx.proespinna.RegistroProespinnaFiltros;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** Revisión de los registros del Programa Especial: aprobar u observar (mismo flujo que PROESPINNA). */
@Service
public class SeguimientoEspecialService {

    private final RegistroEspecialRepository registroRepository;
    private final UsuarioRepository usuarioRepository;
    private final RegistroEspecialService registroService;
    private final HistorialEspecialService historialService;
    private final AuditoriaService auditoriaService;

    public SeguimientoEspecialService(RegistroEspecialRepository registroRepository,
                                      UsuarioRepository usuarioRepository,
                                      RegistroEspecialService registroService,
                                      HistorialEspecialService historialService,
                                      AuditoriaService auditoriaService) {
        this.registroRepository = registroRepository;
        this.usuarioRepository = usuarioRepository;
        this.registroService = registroService;
        this.historialService = historialService;
        this.auditoriaService = auditoriaService;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<RegistroEspecialResponse> bandeja(Long periodoId, Long secretariaId, String estatus,
                                                            Long estrategiaId, String texto, boolean verBorradores,
                                                            Pageable pageable) {
        // verBorradores = true solo para el superadministrador (supervisa en solo lectura)
        var filtro = RegistroEspecialFiltros.de(secretariaId, periodoId, RegistroProespinnaFiltros.estatus(estatus),
                estrategiaId, !verBorradores, texto);
        return PaginaResponse.de(
                registroRepository.findAll(filtro, Paginacion.validar(pageable, RegistroEspecialFiltros.ORDEN_PERMITIDO)),
                registroService::aRespuesta);
    }

    @Transactional(readOnly = true)
    public DetalleEspecialResponse detalle(Long id, boolean verBorradores) {
        RegistroEspecial r = verBorradores
                ? registroRepository.findById(id).orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"))
                : buscarEnviado(id);
        return new DetalleEspecialResponse(registroService.aRespuesta(r), historialService.de(r.getId()));
    }

    /** Conteos por estatus con GROUP BY (no trae los registros a memoria). */
    @Transactional(readOnly = true)
    public ResumenSeguimientoResponse resumen(Long periodoId) {
        List<Object[]> filas = periodoId == null
                ? registroRepository.contarPorEstatus()
                : registroRepository.contarPorEstatusEnPeriodo(periodoId);
        Map<EstatusRegistro, Long> c = new EnumMap<>(EstatusRegistro.class);
        filas.forEach(f -> c.put((EstatusRegistro) f[0], (Long) f[1]));
        long total = c.values().stream().mapToLong(Long::longValue).sum();
        return new ResumenSeguimientoResponse(
                c.getOrDefault(EstatusRegistro.ENVIADO, 0L) + c.getOrDefault(EstatusRegistro.EN_REVISION, 0L),
                c.getOrDefault(EstatusRegistro.OBSERVADO, 0L),
                c.getOrDefault(EstatusRegistro.APROBADO, 0L),
                c.getOrDefault(EstatusRegistro.BORRADOR, 0L),
                total);
    }

    @Transactional
    public DetalleEspecialResponse aprobar(Long id, String comentario, String username) {
        return decidir(id, EstatusRegistro.APROBADO, comentario, username, "REGISTRO_APROBADO");
    }

    @Transactional
    public DetalleEspecialResponse observar(Long id, String comentario, String username) {
        if (comentario == null || comentario.isBlank()) {
            throw NegocioException.invalido("Escribe qué debe corregir la instancia responsable");
        }
        return decidir(id, EstatusRegistro.OBSERVADO, comentario, username, "REGISTRO_OBSERVADO");
    }

    private DetalleEspecialResponse decidir(Long id, EstatusRegistro nuevo, String comentario, String username, String accion) {
        RegistroEspecial r = buscarEnviado(id);
        if (r.getEstatus() != EstatusRegistro.ENVIADO && r.getEstatus() != EstatusRegistro.EN_REVISION) {
            throw NegocioException.invalido("Solo se pueden revisar registros enviados; este está " + r.getEstatus());
        }
        Usuario revisor = usuarioRepository.findByCorreoOrUsername(username, username)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));
        EstatusRegistro anterior = r.getEstatus();
        r.setEstatus(nuevo);
        String texto = comentario == null || comentario.isBlank() ? null : comentario.trim();
        historialService.registrar(r, anterior, nuevo, texto, revisor);
        auditoriaService.registrar(username, accion, "ESPECIAL #" + r.getId() + " (" + r.getSecretaria().getSiglas() + ")");
        return new DetalleEspecialResponse(registroService.aRespuesta(r), historialService.de(r.getId()));
    }

    private RegistroEspecial buscarEnviado(Long id) {
        return registroRepository.findById(id)
                .filter(r -> r.getEstatus() != EstatusRegistro.BORRADOR)
                .orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"));
    }
}
