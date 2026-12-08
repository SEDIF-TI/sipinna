package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.EstatusRegistro;
import com.sippina.gob.mx.model.HistorialEspecial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HistorialEspecialRepository extends JpaRepository<HistorialEspecial, Long> {
    List<HistorialEspecial> findByRegistroIdOrderByFechaAscIdAsc(Long registroId);
    Optional<HistorialEspecial> findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(Long registroId, EstatusRegistro estatus);
    void deleteByRegistroId(Long registroId);
}
