package com.sippina.gob.mx.especial;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

/** Formulario del Programa Especial NNA. La instancia responsable sale del usuario, no del JSON. */
public record RegistroEspecialRequest(
        @NotNull(message = "El periodo es obligatorio")
        Long periodoId,

        @NotNull(message = "El mes reportado es obligatorio")
        @Min(value = 1, message = "Mes de 1 a 12") @Max(value = 12, message = "Mes de 1 a 12")
        Integer mesReportado,

        @NotNull(message = "La estrategia es obligatoria")
        Long estrategiaId,

        @NotNull(message = "La línea de acción es obligatoria")
        Long lineaAccionId,

        List<Long> asociadaIds,

        @Size(max = 255, message = "Máximo 255 caracteres")
        String otrasAsociadas,

        @NotBlank(message = "El nombre del programa o actividad es obligatorio")
        @Size(max = 255, message = "Máximo 255 caracteres")
        String nombreActividad,

        @NotBlank(message = "La descripción es obligatoria")
        @Size(max = 4000, message = "Máximo 4000 caracteres")
        String descripcion,

        @NotBlank(message = "La cobertura es obligatoria")
        @Pattern(regexp = "ESTATAL|MUNICIPAL", message = "La cobertura debe ser ESTATAL o MUNICIPAL")
        String cobertura,

        List<Long> municipioIds,

        @NotBlank(message = "La población objetivo es obligatoria")
        @Size(max = 500, message = "Máximo 500 caracteres")
        String poblacionObjetivo,

        /** null = "No disponible" */
        @PositiveOrZero(message = "No puede ser negativa")
        Long poblacionPotencial,

        @NotNull(message = "La población atendida es obligatoria")
        @PositiveOrZero(message = "No puede ser negativa")
        Long poblacionAtendida,

        @NotNull(message = "La fecha de inicio es obligatoria")
        LocalDate fechaInicio,

        @NotNull(message = "La fecha de conclusión es obligatoria")
        LocalDate fechaConclusion,

        @NotNull(message = "Los beneficiarios por edad son obligatorios")
        @Valid
        BeneficiariosEdadDto beneficiarios,

        @Size(max = 2000, message = "Máximo 2000 caracteres")
        String comentarios
) {
}
