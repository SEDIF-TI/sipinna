package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.RegistroEspecial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RegistroEspecialRepository extends JpaRepository<RegistroEspecial, Long>,
        JpaSpecificationExecutor<RegistroEspecial> {

    /** Conteo por estatus para las tarjetas del panel. */
    @Query("select r.estatus, count(r) from RegistroEspecial r group by r.estatus")
    List<Object[]> contarPorEstatus();

    @Query("select r.estatus, count(r) from RegistroEspecial r where r.periodo.id = :periodoId group by r.estatus")
    List<Object[]> contarPorEstatusEnPeriodo(@Param("periodoId") Long periodoId);
}
