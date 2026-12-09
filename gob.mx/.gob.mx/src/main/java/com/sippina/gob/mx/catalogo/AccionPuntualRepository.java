package com.sippina.gob.mx.catalogo;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccionPuntualRepository extends JpaRepository<AccionPuntual, Long> {
    List<AccionPuntual> findByEstrategiaIdAndActivoTrueOrderByIdAsc(Long estrategiaId);
    List<AccionPuntual> findByActivoTrueOrderByIdAsc();
}
