package com.sippina.gob.mx.catalogo;

import com.sippina.gob.mx.comun.ItemCatalogo;
import java.util.List;

/** Objetivo prioritario con sus estrategias, para armar el combo en dos niveles. */
public record ObjetivoCatalogo(Long id, String clave, String nombre, String descripcion,
                               List<ItemCatalogo> estrategias) {
}
