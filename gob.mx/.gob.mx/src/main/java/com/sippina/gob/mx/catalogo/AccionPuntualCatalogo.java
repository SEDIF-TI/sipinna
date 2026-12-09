package com.sippina.gob.mx.catalogo;

/** Acción puntual con la estrategia a la que pertenece. */
public record AccionPuntualCatalogo(Long id, String clave, String nombre, Long estrategiaId, String estrategiaClave) {
}
