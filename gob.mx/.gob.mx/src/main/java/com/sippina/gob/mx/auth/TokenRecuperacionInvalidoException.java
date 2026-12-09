package com.sippina.gob.mx.auth;

public class TokenRecuperacionInvalidoException extends RuntimeException {
    public TokenRecuperacionInvalidoException() {
        super("El enlace de recuperación no es válido o ya expiró");
    }
}
