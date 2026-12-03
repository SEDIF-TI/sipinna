package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.EstatusRegistro;
import com.sippina.gob.mx.model.RegistroProespinna;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

/** JpaSpecificationExecutor agrega findAll(Specification, Pageable): filtros dinámicos + paginación. */
public interface RegistroProespinnaRepository extends JpaRepository<RegistroProespinna, Long>,
        JpaSpecificationExecutor<RegistroProespinna> {

    List<RegistroProespinna> findBySecretariaIdOrderByFechaCreacionDesc(Long secretariaId);

    /** Bandeja de seguimiento: todo menos los borradores, que son privados de cada secretaría. */
    List<RegistroProespinna> findByEstatusNotOrderByFechaEnvioDesc(EstatusRegistro estatus);
}
