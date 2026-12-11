package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.Paginacion;
import com.sippina.gob.mx.comun.ResumenSeguimientoResponse;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Revisión de los registros enviados por las secretarías.
 * ENVIADO -> APROBADO  (queda como información oficial)
 * ENVIADO -> OBSERVADO (regresa a la secretaría con un comentario)
 */
@Service
public class SeguimientoService {

    private final RegistroProespinnaRepository registroRepository;
    private final UsuarioRepository usuarioRepository;
    private final RegistroProespinnaService registroService;
    private final HistorialRegistroService historialService;
    private final AuditoriaService auditoriaService;

    public SeguimientoService(RegistroProespinnaRepository registroRepository,
                              UsuarioRepository usuarioRepository,
                              RegistroProespinnaService registroService,
                              HistorialRegistroService historialService,
                              AuditoriaService auditoriaService) {
        this.registroRepository = registroRepository;
        this.usuarioRepository = usuarioRepository;
        this.registroService = registroService;
        this.historialService = historialService;
        this.auditoriaService = auditoriaService;
    }

    /**
     * Bandeja paginada con filtros opcionales. El administrador ve todo lo enviado (nunca borradores);
     * el superadministrador, que supervisa, ve también los borradores (verBorradores = true).
     */
    @Transactional(readOnly = true)
    public PaginaResponse<RegistroProespinnaResponse> bandeja(Long periodoId, Long secretariaId, String estatus,
                                                              String texto, boolean verBorradores, Pageable pageable) {
        var filtro = RegistroProespinnaFiltros.de(secretariaId, periodoId,
                RegistroProespinnaFiltros.estatus(estatus), !verBorradores, texto);
        return PaginaResponse.de(
                registroRepository.findAll(filtro, Paginacion.validar(pageable, RegistroProespinnaFiltros.ORDEN_PERMITIDO)),
                registroService::aRespuesta);
    }

    @Transactional(readOnly = true)
    public DetalleSeguimientoResponse detalle(Long id, boolean verBorradores) {
        RegistroProespinna r = verBorradores ? buscar(id) : buscarEnviado(id);
        return new DetalleSeguimientoResponse(registroService.aRespuesta(r), historialService.de(r.getId()));
    }

    @Transactional(readOnly = true)
    public ResumenSeguimientoResponse resumen(Long periodoId) {
        List<RegistroProespinna> todos = registroRepository.findAll().stream()
                .filter(r -> periodoId == null || r.getPeriodo().getId().equals(periodoId))
                .toList();
        return new ResumenSeguimientoResponse(
                contar(todos, EstatusRegistro.ENVIADO),
                contar(todos, EstatusRegistro.OBSERVADO),
                contar(todos, EstatusRegistro.APROBADO),
                contar(todos, EstatusRegistro.BORRADOR),
                todos.size());
    }

    @Transactional
    public DetalleSeguimientoResponse aprobar(Long id, String comentario, String username) {
        return decidir(id, EstatusRegistro.APROBADO, comentario, username, "REGISTRO_APROBADO");
    }

    @Transactional
    public DetalleSeguimientoResponse observar(Long id, String comentario, String username) {
        if (comentario == null || comentario.isBlank()) {
            throw NegocioException.invalido("Escribe qué debe corregir la secretaría");
        }
        return decidir(id, EstatusRegistro.OBSERVADO, comentario, username, "REGISTRO_OBSERVADO");
    }

    private DetalleSeguimientoResponse decidir(Long id, EstatusRegistro nuevo, String comentario,
                                               String username, String accion) {
        RegistroProespinna r = buscarEnviado(id);
        if (r.getEstatus() != EstatusRegistro.ENVIADO && r.getEstatus() != EstatusRegistro.EN_REVISION) {
            throw NegocioException.invalido("Solo se pueden revisar registros enviados; este está " + r.getEstatus());
        }
        Usuario revisor = usuarioRepository.findByCorreoOrUsername(username, username)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));
        EstatusRegistro anterior = r.getEstatus();
        r.setEstatus(nuevo);
        String texto = comentario == null || comentario.isBlank() ? null : comentario.trim();
        historialService.registrar(r, anterior, nuevo, texto, revisor);
        auditoriaService.registrar(username, accion, "PROESPINNA #" + r.getId() + " (" + r.getSecretaria().getSiglas() + ")");
        return new DetalleSeguimientoResponse(registroService.aRespuesta(r), historialService.de(r.getId()));
    }

    private RegistroProespinna buscar(Long id) {
        return registroRepository.findById(id)
                .orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"));
    }

    /** Para el revisor los borradores no existen: son privados de la secretaría. */
    private RegistroProespinna buscarEnviado(Long id) {
        return registroRepository.findById(id)
                .filter(r -> r.getEstatus() != EstatusRegistro.BORRADOR)
                .orElseThrow(() -> NegocioException.noEncontrado("El registro no existe"));
    }

    private static long contar(List<RegistroProespinna> lista, EstatusRegistro estatus) {
        return lista.stream().filter(r -> r.getEstatus() == estatus).count();
    }
}
