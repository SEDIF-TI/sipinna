package com.sippina.gob.mx.periodo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface ProrrogaRepository extends JpaRepository<Prorroga, Long> {

    List<Prorroga> findByPeriodoIdOrderByFechaLimiteDesc(Long periodoId);

    /** Prórrogas vigentes hoy para esa secretaria (o "para todas"). */
    @Query("select p from Prorroga p where (p.secretaria is null or p.secretaria.id = :secretariaId) "
            + "and p.fechaLimite >= :hoy")
    List<Prorroga> vigentesDe(@Param("secretariaId") Long secretariaId, @Param("hoy") LocalDate hoy);

    /** True si esa secretaria (o una prorroga "para todas") tiene prorroga vigente en la fecha dada. */
    @Query("select count(p) > 0 from Prorroga p where p.periodo.id = :periodoId "
            + "and (p.secretaria is null or p.secretaria.id = :secretariaId) "
            + "and p.fechaLimite >= :hoy")
    boolean existeVigente(@Param("periodoId") Long periodoId,
                          @Param("secretariaId") Long secretariaId,
                          @Param("hoy") LocalDate hoy);
}
