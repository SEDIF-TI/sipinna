package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.ItemCatalogo;
import com.sippina.gob.mx.periodo.PeriodoResponse;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record RegistroProespinnaResponse(
        Long id,
        String estatus,
        ItemCatalogo secretaria,
        PeriodoResponse periodo,
        Integer mesReportado,
        ItemCatalogo objetivo,
        ItemCatalogo estrategia,
        /** id de la acción del catálogo; null en registros anteriores al catálogo. */
        Long accionPuntualId,
        /** Texto "clave + descripción" de la acción puntual. */
        String accionPuntual,
        /** Texto legible de las asociadas (catálogo + otros), o null si no aplica. */
        String dependenciaAsociada,
        List<ItemCatalogo> asociadas,
        String otrasAsociadas,
        String nombreActividad,
        String descripcion,
        int numeroActividades,
        String cobertura,
        List<ItemCatalogo> municipios,
        LocalDate fechaInicio,
        LocalDate fechaConclusion,
        BeneficiariosDto beneficiarios,
        int totalNna,
        String comentarios,
        String creadoPor,
        LocalDateTime fechaCreacion,
        LocalDateTime fechaActualizacion,
        LocalDateTime fechaEnvio,
        /** Último comentario del revisor cuando el registro está OBSERVADO; null en otro caso. */
        String observacion,
        /** Usuario del administrador que hizo la última observación; se conserva tras corregirla. null si nunca se observó. */
        String observadoPor,
        /** Fecha de esa última observación; null si nunca se observó. */
        LocalDateTime fechaObservacion
) {
}
