package com.sippina.gob.mx.especial;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Formulario del Programa Especial NNA. La instancia responsable sale del usuario, no del JSON.
 * Para GUARDAR un borrador solo es obligatorio el nombre de la actividad; lo demás puede ir vacío
 * (si se escribe, se valida su formato). Al ENVIAR, el servicio exige que todo esté completo.
 * Sin periodoId se usa el trimestre abierto. Sin beneficiarios, todas las edades cuentan 0.
 */
public record RegistroEspecialRequest(
        Long periodoId,

        @Min(value = 1, message = "Mes de 1 a 12") @Max(value = 12, message = "Mes de 1 a 12")
        Integer mesReportado,

        Long estrategiaId,

        Long lineaAccionId,

        List<Long> asociadaIds,

        @Size(max = 255, message = "Máximo 255 caracteres")
        String otrasAsociadas,

        @NotBlank(message = "El nombre del programa o actividad es obligatorio")
        @Size(max = 255, message = "Máximo 255 caracteres")
        String nombreActividad,

        @Size(max = 4000, message = "Máximo 4000 caracteres")
        String descripcion,

        @Pattern(regexp = "ESTATAL|MUNICIPAL", message = "La cobertura debe ser ESTATAL o MUNICIPAL")
        String cobertura,

        List<Long> municipioIds,

        @Size(max = 500, message = "Máximo 500 caracteres")
        String poblacionObjetivo,

        /** null = "No disponible" */
        @PositiveOrZero(message = "No puede ser negativa")
        Long poblacionPotencial,

        @PositiveOrZero(message = "No puede ser negativa")
        Long poblacionAtendida,

        LocalDate fechaInicio,

        LocalDate fechaConclusion,

        @Valid
        BeneficiariosEdadDto beneficiarios,

        @Size(max = 2000, message = "Máximo 2000 caracteres")
        String comentarios
) {
}
