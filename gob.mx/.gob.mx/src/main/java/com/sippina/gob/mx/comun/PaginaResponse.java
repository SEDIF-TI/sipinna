package com.sippina.gob.mx.comun;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

/**
 * Respuesta paginada con forma fija para el frontend:
 * { "content": [...], "page": { "size": 10, "number": 0, "totalElements": 57, "totalPages": 6 } }
 * "number" empieza en 0 (la primera página es la 0).
 */
public record PaginaResponse<T>(List<T> content, InfoPagina page) {

    public record InfoPagina(int size, int number, long totalElements, int totalPages) {
    }

    /** Convierte una página de entidades en una página de DTOs (llamar dentro de la transacción). */
    public static <E, T> PaginaResponse<T> de(Page<E> pagina, Function<E, T> convertir) {
        return new PaginaResponse<>(
                pagina.getContent().stream().map(convertir).toList(),
                new InfoPagina(pagina.getSize(), pagina.getNumber(), pagina.getTotalElements(), pagina.getTotalPages()));
    }
}
