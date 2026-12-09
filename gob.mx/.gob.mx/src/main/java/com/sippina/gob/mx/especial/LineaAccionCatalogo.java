package com.sippina.gob.mx.especial;

/** Línea de acción para el select: responsables = siglas de quién la ejecuta (ej. "SG y SSP"). */
public record LineaAccionCatalogo(Long id, String clave, String nombre, String responsables) {
}
