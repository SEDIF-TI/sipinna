package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.Secretaria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

/**
 * Búsqueda paginada de secretarías para el panel de administración.
 * Va aparte de SecretariaRepository para no modificar el archivo que también usa el frontend
 * (catálogo de secretarías); Spring permite varios repositorios para la misma entidad.
 */
public interface SecretariaBusquedaRepository extends JpaRepository<Secretaria, Long>, JpaSpecificationExecutor<Secretaria> {
}
