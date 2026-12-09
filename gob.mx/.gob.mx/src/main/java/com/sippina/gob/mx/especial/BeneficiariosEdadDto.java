package com.sippina.gob.mx.especial;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * NNA beneficiados por edad exacta: la posición de la lista es la edad.
 * mujeres[0] = niñas de 0 años ... mujeres[17] = adolescentes mujeres de 17 años. Igual para hombres.
 */
public record BeneficiariosEdadDto(
        @NotNull(message = "Faltan las cantidades de mujeres")
        @Size(min = 18, max = 18, message = "Deben ser 18 cantidades: de 0 a 17 años")
        List<@NotNull(message = "No puede ir vacío: usa 0") @Min(value = 0, message = "No puede ser negativo")
             @Max(value = 1_000_000, message = "Cantidad demasiado grande") Integer> mujeres,

        @NotNull(message = "Faltan las cantidades de hombres")
        @Size(min = 18, max = 18, message = "Deben ser 18 cantidades: de 0 a 17 años")
        List<@NotNull(message = "No puede ir vacío: usa 0") @Min(value = 0, message = "No puede ser negativo")
             @Max(value = 1_000_000, message = "Cantidad demasiado grande") Integer> hombres
) {
}
