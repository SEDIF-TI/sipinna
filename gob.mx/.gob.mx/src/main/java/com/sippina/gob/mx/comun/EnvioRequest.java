package com.sippina.gob.mx.comun;

import jakarta.validation.constraints.Size;

/**
 * Cuerpo opcional al enviar un registro. En un reenvío (el registro estaba OBSERVADO), {@code respuesta} es lo
 * que la capturista contesta a las observaciones del administrador, con el mismo formato por punto
 * ("Punto 2 · …: texto"). Se guarda en el historial en lugar de "Reenviado con correcciones".
 * En un primer envío se ignora.
 */
public record EnvioRequest(
        @Size(max = 2000, message = "Máximo 2000 caracteres")
        String respuesta
) {
    /** Comentario del historial para este envío. */
    public static String comentarioDe(EstatusRegistro anterior, EnvioRequest datos) {
        if (anterior != EstatusRegistro.OBSERVADO) return "Enviado a revisión";
        String r = datos == null || datos.respuesta() == null ? "" : datos.respuesta().trim();
        return r.isEmpty() ? "Reenviado con correcciones" : r;
    }
}
