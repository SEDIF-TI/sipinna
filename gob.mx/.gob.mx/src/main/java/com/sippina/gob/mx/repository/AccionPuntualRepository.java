package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.AccionPuntual;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccionPuntualRepository extends JpaRepository<AccionPuntual, Long> {
    List<AccionPuntual> findByEstrategiaIdAndActivoTrueOrderByIdAsc(Long estrategiaId);
    List<AccionPuntual> findByActivoTrueOrderByIdAsc();
}
