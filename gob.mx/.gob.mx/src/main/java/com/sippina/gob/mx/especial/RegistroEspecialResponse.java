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
        String observacion
) {
}
