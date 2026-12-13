package com.sippina.gob.mx.proespinna;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * Cuerpo para crear o editar un registro PROESPINNA (formato 2026).
 * Para GUARDAR un borrador solo es obligatorio el nombre de la actividad; lo demás puede ir vacío
 * (si se escribe, se valida su formato). Al ENVIAR, el servicio exige que todo esté completo.
 * Sin periodoId se usa el trimestre abierto.
 */
public record RegistroProespinnaRequest(
        Long periodoId,

        @Min(value = 1, message = "El mes va de 1 a 12")
        @Max(value = 12, message = "El mes va de 1 a 12")
        Integer mesReportado,

        Long estrategiaId,

        Long accionPuntualId,

        /** Dependencias del catálogo que participaron; vacío o null = "No aplica". */
        List<Long> asociadaIds,

        /** "Otros": organizaciones, empresas o municipios que no están en el catálogo. */
        @Size(max = 255, message = "Máximo 255 caracteres")
        String otrasAsociadas,

        @NotBlank(message = "El nombre del programa o actividad es obligatorio")
        @Size(max = 255, message = "Máximo 255 caracteres")
        String nombreActividad,

        @Size(max = 4000, message = "Máximo 4000 caracteres")
        String descripcion,

        @Min(value = 1, message = "Debe ser al menos 1")
        @Max(value = 100000, message = "El número de actividades no es válido")
        Integer numeroActividades,

        @Pattern(regexp = "ESTATAL|MUNICIPAL", message = "La cobertura debe ser ESTATAL o MUNICIPAL")
        String cobertura,

        List<Long> municipioIds,

        LocalDate fechaInicio,

        LocalDate fechaConclusion,

        @Valid
        BeneficiariosDto beneficiarios,

        @Size(max = 2000, message = "Máximo 2000 caracteres")
        String comentarios
) {
}