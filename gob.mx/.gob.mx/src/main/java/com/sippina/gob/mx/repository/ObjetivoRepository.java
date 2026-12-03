package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.Objetivo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ObjetivoRepository extends JpaRepository<Objetivo, Long> {
    List<Objetivo> findByProgramaOrderByClaveAsc(String programa);
}
