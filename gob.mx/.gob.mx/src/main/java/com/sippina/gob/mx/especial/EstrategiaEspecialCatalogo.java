package com.sippina.gob.mx.especial;

import java.util.List;

/** Estrategia del Programa Especial con sus líneas de acción anidadas (son pocas: 3 y 27). */
public record EstrategiaEspecialCatalogo(Long id, String clave, String nombre, List<LineaAccionCatalogo> lineas) {
}
