package com.sippina.gob.mx.comun;

/**
 * Los dos programas que captura el sistema. Cada dependencia participa en uno, en otro o en ambos,
 * según las listas desplegables de los formatos oficiales 2026:
 * PROESPINNA = 15 dependencias, Programa Especial = 12.
 */
public enum Programa {
    PROESPINNA("PROESPINNA"),
    ESPECIAL("Programa Especial");

    private final String nombre;

    Programa(String nombre) {
        this.nombre = nombre;
    }

    public String nombre() {
        return nombre;
    }

    /** Acepta "proespinna", "ESPECIAL"... (sin importar mayúsculas). */
    public static Programa de(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        for (Programa p : values()) {
            if (p.name().equalsIgnoreCase(texto.trim())) {
                return p;
            }
        }
        throw NegocioException.invalido("Programa no válido: usa PROESPINNA o ESPECIAL");
    }
}
