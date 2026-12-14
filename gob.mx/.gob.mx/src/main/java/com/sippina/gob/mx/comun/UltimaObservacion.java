package com.sippina.gob.mx.comun;

import java.time.LocalDateTime;

/**
 * La observación más reciente de un registro: qué se pidió corregir, quién lo pidió y cuándo.
 * Se conserva aunque el registro ya se haya corregido y reenviado.
 */
public record UltimaObservacion(String comentario, String usuario, LocalDateTime fecha) {
}
