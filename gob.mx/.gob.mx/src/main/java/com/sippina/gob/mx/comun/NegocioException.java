package com.sippina.gob.mx.comun;

import org.springframework.http.HttpStatus;

/**
 * Error de una regla del sistema (dato duplicado, registro inexistente,
 * secretaría ocupada...). Lleva el código HTTP que debe recibir el frontend.
 */
public class NegocioException extends RuntimeException {

    private final HttpStatus status;
    /** Errores por campo (ej. lo que le falta a un registro para enviarse). Puede ser null. */
    private final java.util.Map<String, String> detalles;

    public NegocioException(HttpStatus status, String mensaje) {
        this(status, mensaje, null);
    }

    public NegocioException(HttpStatus status, String mensaje, java.util.Map<String, String> detalles) {
        super(mensaje);
        this.status = status;
        this.detalles = detalles == null ? null : new java.util.LinkedHashMap<>(detalles);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public java.util.Map<String, String> getDetalles() {
        return detalles;
    }

    /** 400 con la lista de campos que faltan, en "detalles". */
    public static NegocioException incompleto(String mensaje, java.util.Map<String, String> detalles) {
        return new NegocioException(HttpStatus.BAD_REQUEST, mensaje, detalles);
    }

    public static NegocioException noEncontrado(String mensaje) {
        return new NegocioException(HttpStatus.NOT_FOUND, mensaje);
    }

    public static NegocioException conflicto(String mensaje) {
        return new NegocioException(HttpStatus.CONFLICT, mensaje);
    }

    public static NegocioException prohibido(String mensaje) {
        return new NegocioException(HttpStatus.FORBIDDEN, mensaje);
    }

    public static NegocioException invalido(String mensaje) {
        return new NegocioException(HttpStatus.BAD_REQUEST, mensaje);
    }
}
