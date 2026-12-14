package com.sippina.gob.mx.auth;

import java.util.List;
import java.util.Set;

public record UsuarioActualResponse(
        Long id,
        String username,
        String correo,
        String rol,
        String secretaria,
        Set<String> permisos,
        /** Programas en los que puede capturar su dependencia: el frontend muestra solo esos menús. */
        List<String> programas,
        /** true = primer ingreso: debe cambiar la contraseña antes de usar el sistema. */
        boolean debeCambiarPassword) {
}
