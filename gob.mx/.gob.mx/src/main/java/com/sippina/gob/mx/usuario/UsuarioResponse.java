package com.sippina.gob.mx.usuario;

import java.time.LocalDateTime;
import java.util.List;

/** Nunca incluye la contraseña. */
public record UsuarioResponse(
        Long id,
        String username,
        String correo,
        String rol,
        Long secretariaId,
        String secretaria,
        boolean activo,
        LocalDateTime fechaCreacion,
        LocalDateTime ultimoAcceso,
        /** Programas en los que capturará (los de su secretaría). Vacío para administradores. */
        List<String> programas
) {
}
