package com.sippina.gob.mx.proespinna;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Cuerpo para crear o editar un registro PROESPINNA (formato 2026). */
public record RegistroProespinnaRequest(
        @NotNull(message = "El periodo es obligatorio")
        Long periodoId,

        @NotNull(message = "El mes reportado es obligatorio")
        @Min(value = 1, message = "El mes va de 1 a 12")
        @Max(value = 12, message = "El mes va de 1 a 12")
        Integer mesReportado,

        @NotNull(message = "La estrategia es obligatoria")
        Long estrategiaId,

        @NotNull(message = "La acción puntual es obligatoria")
        Long accionPuntualId,

        /** Dependencias del catálogo que participaron; vacío o null = "No aplica". */
        List<Long> asociadaIds,

        /** "Otros": organizaciones, empresas o municipios que no están en el catálogo. */
        @Size(max = 255, message = "Máximo 255 caracteres")
        String otrasAsociadas,

        @NotBlank(message = "El nombre del programa o actividad es obligatorio")
        @Size(max = 255, message = "Máximo 255 caracteres")
        String nombreActividad,

        @NotBlank(message = "La descripción es obligatoria")
        @Size(max = 4000, message = "Máximo 4000 caracteres")
        String descripcion,

        @NotNull(message = "El número de actividades es obligatorio")
        @Min(value = 1, message = "Debe ser al menos 1")
        @Max(value = 100000, message = "El número de actividades no es válido")
        Integer numeroActividades,

        @NotBlank(message = "La cobertura es obligatoria")
        @Pattern(regexp = "ESTATAL|MUNICIPAL", message = "La cobertura debe ser ESTATAL o MUNICIPAL")
        String cobertura,

        List<Long> municipioIds,

        @NotNull(message = "La fecha de inicio es obligatoria")
        LocalDate fechaInicio,

        @NotNull(message = "La fecha de conclusión es obligatoria")
        LocalDate fechaConclusion,

        @NotNull(message = "La población beneficiada es obligatoria")
        @Valid
        BeneficiariosDto beneficiarios,

        @Size(max = 2000, message = "Máximo 2000 caracteres")
        String comentarios
) {
}