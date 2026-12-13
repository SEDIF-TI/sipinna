package com.sippina.gob.mx.proespinna;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Población beneficiada por sexo y grupo de edad (formato PROESPINNA). Vacío = 0. */
public record BeneficiariosDto(
        @Min(value = 0, message = "No puede ser negativo") Integer ninas0a5,
        @Min(value = 0, message = "No puede ser negativo") Integer ninas6a8,
        @Min(value = 0, message = "No puede ser negativo") Integer ninas9a11,
        @Min(value = 0, message = "No puede ser negativo") Integer adolescentesMujeres12a14,
        @Min(value = 0, message = "No puede ser negativo") Integer adolescentesMujeres15a17,
        @Min(value = 0, message = "No puede ser negativo") Integer ninos0a5,
        @Min(value = 0, message = "No puede ser negativo") Integer ninos6a8,
        @Min(value = 0, message = "No puede ser negativo") Integer ninos9a11,
        @Min(value = 0, message = "No puede ser negativo") Integer adolescentesHombres12a14,
        @Min(value = 0, message = "No puede ser negativo") Integer adolescentesHombres15a17
) {
}
