package com.sippina.gob.mx.auth;

import java.util.Set;

public record LoginResponse(
        String token,
        String tipo,
        long expiraEnSegundos,
        Long id,
        String username,
        String rol,
        Set<String> permisos) {
}