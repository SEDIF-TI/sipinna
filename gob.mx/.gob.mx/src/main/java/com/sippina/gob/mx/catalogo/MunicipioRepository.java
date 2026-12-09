package com.sippina.gob.mx.catalogo;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MunicipioRepository extends JpaRepository<Municipio, Long> {
    List<Municipio> findAllByOrderByNombreAsc();
}
