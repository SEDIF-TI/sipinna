package com.sippina.gob.mx.comun;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Convierte NegocioException en el mismo JSON de error que usa
 * GlobalExceptionHandler. Tiene prioridad alta para que el manejador
 * genérico de Exception (500) no la atrape primero.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class NegocioExceptionHandler {

    @ExceptionHandler(NegocioException.class)
    public ResponseEntity<Map<String, Object>> manejar(NegocioException ex, HttpServletRequest request) {
        return responder(ex.getStatus(), ex.getMessage(), request, ex.getDetalles());
    }

    /** 400 cuando un parámetro de la URL no tiene el tipo esperado (ej. ?periodoId=abc o ?desde=ayer). */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> parametroInvalido(MethodArgumentTypeMismatchException ex,
                                                                  HttpServletRequest request) {
        return responder(HttpStatus.BAD_REQUEST,
                "El parámetro '" + ex.getName() + "' tiene un valor no válido: " + ex.getValue(), request, null);
    }

    private ResponseEntity<Map<String, Object>> responder(HttpStatus status, String mensaje, HttpServletRequest request,
                                                          Map<String, String> detalles) {
        Map<String, Object> cuerpo = new LinkedHashMap<>();
        cuerpo.put("status", status.value());
        cuerpo.put("error", status.getReasonPhrase());
        cuerpo.put("mensaje", mensaje);
        cuerpo.put("ruta", request.getRequestURI());
        cuerpo.put("fecha", LocalDateTime.now());
        cuerpo.put("detalles", detalles);
        return ResponseEntity.status(status).body(cuerpo);
    }
}
