package com.sippina.gob.mx.secretaria;

import com.sippina.gob.mx.comun.EstadoRequest;
import com.sippina.gob.mx.comun.PaginaResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Consultar (GET): quien opera (GESTIONAR_USUARIOS) y el superadministrador, que supervisa en solo lectura.
 * Modificar (POST/PUT/PATCH/DELETE): solo quien opera.
 */
@RestController
@RequestMapping("/api/secretarias")
public class SecretariaController {

    private final SecretariaService secretariaService;

    public SecretariaController(SecretariaService secretariaService) {
        this.secretariaService = secretariaService;
    }

    /** Paginado. Ej: /api/secretarias?page=0&size=10&sort=nombre,asc&q=salud&activo=true */
    @GetMapping
    @PreAuthorize("hasAnyAuthority('GESTIONAR_USUARIOS', 'SUPERVISAR')")
    public PaginaResponse<SecretariaResponse> listar(@RequestParam(required = false) String q,
                                                     @RequestParam(required = false) Boolean activo,
                                                     @PageableDefault(size = 10, sort = "nombre") Pageable pageable) {
        return secretariaService.listar(q, activo, pageable);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    @ResponseStatus(HttpStatus.CREATED)
    public SecretariaResponse crear(@Valid @RequestBody SecretariaRequest datos, Authentication auth) {
        return secretariaService.crear(datos, auth.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    public SecretariaResponse editar(@PathVariable Long id, @Valid @RequestBody SecretariaRequest datos, Authentication auth) {
        return secretariaService.editar(id, datos, auth.getName());
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    public SecretariaResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest datos, Authentication auth) {
        return secretariaService.cambiarEstado(id, datos.activo(), auth.getName());
    }
}
