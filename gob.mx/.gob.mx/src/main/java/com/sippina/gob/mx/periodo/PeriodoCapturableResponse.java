package com.sippina.gob.mx.periodo;

import java.time.LocalDate;

/** Periodo donde una secretaría puede capturar: abierto, o cerrado pero con prórroga vigente. */
public record PeriodoCapturableResponse(Long id, int anio, int trimestre, String etiqueta,
                                        LocalDate fechaInicio, LocalDate fechaFin, boolean abierto,
                                        boolean viaProrroga, LocalDate prorrogaHasta) {
}
