package com.sippina.gob.mx.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface TokenRevocadoRepository extends JpaRepository<TokenRevocado, Long> {
    boolean existsByJti(String jti);
    long deleteByExpiracionBefore(LocalDateTime fecha);
}
