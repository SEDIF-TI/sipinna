package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.comun.ItemCatalogo;
import com.sippina.gob.mx.periodo.PeriodoResponse;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record RegistroEspecialResponse(
        Long id,
        String estatus,
        ItemCatalogo secretaria,
        PeriodoResponse periodo,
        Integer mesReportado,
        ItemCatalogo estrategia,
        Long lineaAccionId,
        String lineaAccion,
        String dependenciaAsociada,
        List<ItemCatalogo> asociadas,
        String otrasAsociadas,
        String nombreActividad,
        String descripcion,
        String cobertura,
        List<ItemCatalogo> municipios,
        String poblacionObjetivo,
        Long poblacionPotencial,
        Long poblacionAtendida,
        LocalDate fechaInicio,
        LocalDate fechaConclusion,
        BeneficiariosEdadDto beneficiarios,
        int totalMujeres,
        int totalHombres,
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
