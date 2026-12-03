package com.sippina.gob.mx.util;

import com.sippina.gob.mx.exception.NegocioException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Set;
import java.util.TreeSet;

/**
 * Reglas comunes para todos los listados paginados:
 *  - Máximo 100 elementos por página (si piden más, se recorta a 100).
 *  - Solo se puede ordenar por los campos que cada listado permite (evita sort=password).
 *  - Se agrega "id" como desempate para que ningún registro se repita ni se pierda entre páginas.
 */
public final class Paginacion {

    public static final int MAXIMO_POR_PAGINA = 100;

    private Paginacion() {
    }

    public static Pageable validar(Pageable solicitada, Set<String> camposPermitidos) {
        for (Sort.Order orden : solicitada.getSort()) {
            if (!camposPermitidos.contains(orden.getProperty())) {
                throw NegocioException.invalido("No se puede ordenar por '" + orden.getProperty()
                        + "'. Campos permitidos: " + String.join(", ", new TreeSet<>(camposPermitidos)));
            }
        }
        Sort orden = solicitada.getSort();
        if (orden.getOrderFor("id") == null) {
            orden = orden.and(Sort.by(Sort.Direction.DESC, "id"));
        }
        int tamano = Math.min(solicitada.getPageSize(), MAXIMO_POR_PAGINA);
        return PageRequest.of(solicitada.getPageNumber(), tamano, orden);
    }

    /** Texto para LIKE: minúsculas y con % y _ escapados (para que el usuario no meta comodines). */
    public static String patronContiene(String texto) {
        String limpio = texto.trim().toLowerCase()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + limpio + "%";
    }

    public static boolean tieneTexto(String texto) {
        return texto != null && !texto.isBlank();
    }
}
