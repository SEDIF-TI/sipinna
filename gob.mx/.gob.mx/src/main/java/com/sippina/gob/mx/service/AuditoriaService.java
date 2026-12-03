package com.sippina.gob.mx.service;

import com.sippina.gob.mx.dto.AuditoriaResponse;
import com.sippina.gob.mx.dto.PaginaResponse;
import com.sippina.gob.mx.exception.NegocioException;
import com.sippina.gob.mx.model.Auditoria;
import com.sippina.gob.mx.repository.AuditoriaRepository;
import com.sippina.gob.mx.util.Paginacion;
import jakarta.persistence.criteria.Predicate;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaRepository auditoriaRepository;

    // REQUIRES_NEW: se guarda en su propia transacción, aunque la operación que la llama falle
    // (así un LOGIN_FALLIDO queda registrado aunque el login lance una excepción)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registrar(String usuario, String accion, String detalle) {
        auditoriaRepository.save(new Auditoria(usuario, accion, detalle, ipActual()));
    }

    private static final Set<String> ORDEN_PERMITIDO = Set.of("fecha", "usuario", "accion", "id");

    /**
     * Bitácora paginada, filtros opcionales:
     * usuario (contiene), accion (exacta, ej. LOGIN_FALLIDO), desde / hasta (fechas yyyy-MM-dd, inclusivas).
     */
    @Transactional(readOnly = true)
    public PaginaResponse<AuditoriaResponse> buscar(String usuario, String accion, LocalDate desde, LocalDate hasta,
                                                    Pageable pageable) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw NegocioException.invalido("La fecha 'hasta' no puede ser anterior a 'desde'");
        }
        Specification<Auditoria> filtro = (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (Paginacion.tieneTexto(usuario)) {
                condiciones.add(cb.like(cb.lower(root.get("usuario")), Paginacion.patronContiene(usuario), '\\'));
            }
            if (Paginacion.tieneTexto(accion)) {
                condiciones.add(cb.equal(root.get("accion"), accion.trim().toUpperCase(Locale.ROOT)));
            }
            if (desde != null) {
                condiciones.add(cb.greaterThanOrEqualTo(root.get("fecha"), desde.atStartOfDay()));
            }
            if (hasta != null) {
                condiciones.add(cb.lessThan(root.get("fecha"), hasta.plusDays(1).atStartOfDay()));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };
        return PaginaResponse.de(
                auditoriaRepository.findAll(filtro, Paginacion.validar(pageable, ORDEN_PERMITIDO)),
                AuditoriaResponse::de);
    }

    // IP de quien hace la petición (X-Forwarded-For cuando hay un proxy, como Nginx en producción)
    private String ipActual() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes atributos) {
            HttpServletRequest request = atributos.getRequest();
            String reenviada = request.getHeader("X-Forwarded-For");
            if (reenviada != null && !reenviada.isBlank()) {
                return reenviada.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        }
        return null;
    }
}
