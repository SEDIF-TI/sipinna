package com.sippina.gob.mx.especial;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EstrategiaEspecialRepository extends JpaRepository<EstrategiaEspecial, Long> {
    Optional<EstrategiaEspecial> findByClave(String clave);
    List<EstrategiaEspecial> findByActivoTrueOrderByClaveAsc();
}
