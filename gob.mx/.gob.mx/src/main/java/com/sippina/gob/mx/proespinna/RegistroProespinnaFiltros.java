package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.Paginacion;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Filtros dinámicos de los registros PROESPINNA (se traducen a un WHERE).
 * Cada condición se agrega solo si el filtro viene en la URL.
 */
public final class RegistroProespinnaFiltros {

    /** Campos por los que el frontend puede ordenar con ?sort=campo,asc|desc */
    public static final Set<String> ORDEN_PERMITIDO = Set.of(
            "id", "fechaCreacion", "fechaActualizacion", "fechaEnvio", "nombreActividad",
            "estatus", "mesReportado", "totalNna", "numeroActividades", "fechaInicio",
            "secretaria.nombre", "periodo.anio", "periodo.trimestre");

    private RegistroProespinnaFiltros() {
    }

    /**
     * @param secretariaId      solo de esa secretaría (mis registros siempre lo manda)
     * @param excluirBorradores la bandeja del revisor nunca ve borradores
     * @param texto             busca en nombre de la actividad, descripción, acción puntual y dependencia asociada
     */
    public static Specification<RegistroProespinna> de(Long secretariaId, Long periodoId, EstatusRegistro estatus,
                                                       boolean excluirBorradores, String texto) {
        return (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (secretariaId != null) {
                condiciones.add(cb.equal(root.get("secretaria").get("id"), secretariaId));
            }
            if (periodoId != null) {
                condiciones.add(cb.equal(root.get("periodo").get("id"), periodoId));
            }
            if (estatus != null) {
                condiciones.add(cb.equal(root.get("estatus"), estatus));
            }
            if (excluirBorradores) {
                condiciones.add(cb.notEqual(root.get("estatus"), EstatusRegistro.BORRADOR));
            }
            if (Paginacion.tieneTexto(texto)) {
                String patron = Paginacion.patronContiene(texto);
                condiciones.add(cb.or(
                        cb.like(cb.lower(root.get("nombreActividad")), patron, '\\'),
                        cb.like(cb.lower(root.get("descripcion")), patron, '\\'),
                        cb.like(cb.lower(root.get("accionPuntual")), patron, '\\'),
                        cb.like(cb.lower(root.get("dependenciaAsociada")), patron, '\\')));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };
    }

    /** "enviado" -> ENVIADO; vacío -> null (sin filtro); otro texto -> 400. */
    public static EstatusRegistro estatus(String estatus) {
        if (estatus == null || estatus.isBlank()) {
            return null;
        }
        try {
            return EstatusRegistro.valueOf(estatus.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw NegocioException.invalido("Estatus no válido: " + estatus);
        }
    }
}
