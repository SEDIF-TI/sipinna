package com.sippina.gob.mx.catalogo;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ObjetivoRepository extends JpaRepository<Objetivo, Long> {
    List<Objetivo> findByProgramaOrderByClaveAsc(String programa);
}
