package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.EstadoRequest;
import com.sippina.gob.mx.dto.PaginaResponse;
import com.sippina.gob.mx.dto.SecretariaRequest;
import com.sippina.gob.mx.dto.SecretariaResponse;
import com.sippina.gob.mx.service.SecretariaService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/secretarias")
@PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
public class SecretariaController {

    private final SecretariaService secretariaService;

    public SecretariaController(SecretariaService secretariaService) {
        this.secretariaService = secretariaService;
    }

    /** Paginado. Ej: /api/secretarias?page=0&size=10&sort=nombre,asc&q=salud&activo=true */
    @GetMapping
    public PaginaResponse<SecretariaResponse> listar(@RequestParam(required = false) String q,
                                                     @RequestParam(required = false) Boolean activo,
                                                     @PageableDefault(size = 10, sort = "nombre") Pageable pageable) {
        return secretariaService.listar(q, activo, pageable);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SecretariaResponse crear(@Valid @RequestBody SecretariaRequest datos, Authentication auth) {
        return secretariaService.crear(datos, auth.getName());
    }

    @PutMapping("/{id}")
    public SecretariaResponse editar(@PathVariable Long id, @Valid @RequestBody SecretariaRequest datos, Authentication auth) {
        return secretariaService.editar(id, datos, auth.getName());
    }

    @PatchMapping("/{id}/estado")
    public SecretariaResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest datos, Authentication auth) {
        return secretariaService.cambiarEstado(id, datos.activo(), auth.getName());
    }
}
