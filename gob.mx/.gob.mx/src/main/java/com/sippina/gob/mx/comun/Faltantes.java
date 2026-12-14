package com.sippina.gob.mx.comun;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Junta los campos que le faltan a un registro antes de enviarlo, para responder
 * con TODOS a la vez (y no uno por uno).
 *
 *   new Faltantes()
 *       .si(r.getMesReportado() == null, "mesReportado", "El mes reportado es obligatorio")
 *       .lanzarSiHay();
 */
public final class Faltantes {

    private final Map<String, String> campos = new LinkedHashMap<>();

    /** Si "falta" es true, anota el campo con su mensaje. */
    public Faltantes si(boolean falta, String campo, String mensaje) {
        if (falta) {
            campos.putIfAbsent(campo, mensaje);
        }
        return this;
    }

    public Map<String, String> campos() {
        return Collections.unmodifiableMap(campos);
    }

    /** 400 con la lista de lo que falta en "detalles". No hace nada si está completo. */
    public void lanzarSiHay() {
        if (!campos.isEmpty()) {
            throw NegocioException.incompleto("Completa el registro antes de enviarlo", campos);
        }
    }

    public static boolean vacio(String texto) {
        return texto == null || texto.isBlank();
    }
}
