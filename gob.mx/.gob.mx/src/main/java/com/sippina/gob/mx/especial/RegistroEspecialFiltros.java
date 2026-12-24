package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.Paginacion;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Filtros dinámicos de los registros del Programa Especial (mismo principio que RegistroProespinnaFiltros). */
public final class RegistroEspecialFiltros {

    public static final Set<String> ORDEN_PERMITIDO = Set.of(
            "id", "fechaCreacion", "fechaActualizacion", "fechaEnvio", "nombreActividad", "estatus",
            "mesReportado", "totalNna", "poblacionAtendida", "fechaInicio",
            "secretaria.nombre", "periodo.anio", "periodo.trimestre");

    private RegistroEspecialFiltros() {
    }

    public static Specification<RegistroEspecial> de(Long secretariaId, Long periodoId, EstatusRegistro estatus,
                                                     Long estrategiaId, boolean excluirBorradores, String texto) {
        return (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (secretariaId != null) condiciones.add(cb.equal(root.get("secretaria").get("id"), secretariaId));
            if (periodoId != null) condiciones.add(cb.equal(root.get("periodo").get("id"), periodoId));
            if (estatus != null) condiciones.add(cb.equal(root.get("estatus"), estatus));
            if (estrategiaId != null) condiciones.add(cb.equal(root.get("estrategia").get("id"), estrategiaId));
            if (excluirBorradores) condiciones.add(cb.notEqual(root.get("estatus"), EstatusRegistro.BORRADOR));
            if (Paginacion.tieneTexto(texto)) {
                String patron = Paginacion.patronContiene(texto);
                condiciones.add(cb.or(
                        cb.like(cb.lower(root.get("nombreActividad")), patron, '\\'),
                        cb.like(cb.lower(root.get("descripcion")), patron, '\\'),
                        cb.like(cb.lower(root.get("lineaAccion")), patron, '\\'),
                        cb.like(cb.lower(root.get("poblacionObjetivo")), patron, '\\')));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };
    }
}
