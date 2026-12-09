package com.sippina.gob.mx.secretaria;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SecretariaRepository extends JpaRepository<Secretaria, Long> {
    Optional<Secretaria> findByNombre(String nombre);

    List<Secretaria> findByActivoTrueOrderByNombreAsc();

    List<Secretaria> findByActivoTrueAndParticipaProespinnaTrueOrderByNombreAsc();

    List<Secretaria> findByActivoTrueAndParticipaEspecialTrueOrderByNombreAsc();

    /** Las dependencias activas que participan en ese programa (null = todas las activas). */
    default List<Secretaria> participantes(com.sippina.gob.mx.comun.Programa programa) {
        if (programa == null) return findByActivoTrueOrderByNombreAsc();
        return programa == com.sippina.gob.mx.comun.Programa.PROESPINNA
                ? findByActivoTrueAndParticipaProespinnaTrueOrderByNombreAsc()
                : findByActivoTrueAndParticipaEspecialTrueOrderByNombreAsc();
    }
}