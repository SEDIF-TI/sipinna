package com.sippina.gob.mx.repository;

import com.sippina.gob.mx.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long>, JpaSpecificationExecutor<Usuario> {
    Optional<Usuario> findByCorreoOrUsername(String correo, String username);
    Optional<Usuario> findByCorreo(String correo);

    /** Solo la fecha del último cambio de contraseña (consulta ligera para el filtro JWT). */
    @Query("select u.passwordCambiadaEn from Usuario u where u.username = :username")
    LocalDateTime passwordCambiadaEn(@Param("username") String username);
}
