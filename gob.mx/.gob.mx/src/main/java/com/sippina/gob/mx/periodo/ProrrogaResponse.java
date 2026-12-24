package com.sippina.gob.mx.periodo;

import java.time.LocalDate;

/** secretaria = null -> "Todas las secretarías". vigente = sigue válida hoy. */
public record ProrrogaResponse(Long id, Long periodoId, Long secretariaId, String secretaria,
                               LocalDate fechaLimite, String creadoPor, boolean vigente) {
}
