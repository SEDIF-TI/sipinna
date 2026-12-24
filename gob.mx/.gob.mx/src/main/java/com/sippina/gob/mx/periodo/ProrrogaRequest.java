package com.sippina.gob.mx.periodo;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

/**
 * Crear una prorroga de un periodo.
 * paraTodas = true: aplica a todas las secretarias (se ignora secretariaIds).
 * paraTodas = false/null: aplica a las secretarias de secretariaIds.
 */
public record ProrrogaRequest(
        @NotNull(message = "La fecha límite es obligatoria")
        LocalDate fechaLimite,
        Boolean paraTodas,
        List<Long> secretariaIds
) {
}
