package com.sippina.gob.mx.especial;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LineaAccionEspecialRepository extends JpaRepository<LineaAccionEspecial, Long> {
    Optional<LineaAccionEspecial> findByClave(String clave);
    List<LineaAccionEspecial> findByActivoTrueOrderByIdAsc();
}
