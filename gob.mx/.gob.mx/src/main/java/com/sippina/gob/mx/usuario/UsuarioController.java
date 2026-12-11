package com.sippina.gob.mx.usuario;

import com.sippina.gob.mx.comun.EstadoRequest;
import com.sippina.gob.mx.comun.PaginaResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Consultar (GET): quien opera (GESTIONAR_USUARIOS) y el superadministrador, que supervisa en solo lectura.
 * Modificar (POST/PUT/PATCH/DELETE): solo quien opera.
 */
@RestController
@RequestMapping("/api")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    /** Para llenar el combo de roles en el formulario. */
    @GetMapping("/roles")
    @PreAuthorize("hasAnyAuthority('GESTIONAR_USUARIOS', 'SUPERVISAR')")
    public List<String> roles() {
        return usuarioService.roles();
    }

    /** Paginado. Ej: /api/usuarios?page=0&size=10&sort=username,asc&q=ana&rol=USUARIO&activo=true */
    @GetMapping("/usuarios")
    @PreAuthorize("hasAnyAuthority('GESTIONAR_USUARIOS', 'SUPERVISAR')")
    public PaginaResponse<UsuarioResponse> listar(@RequestParam(required = false) String q,
                                                  @RequestParam(required = false) String rol,
                                                  @RequestParam(required = false) Boolean activo,
                                                  @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return usuarioService.listar(q, rol, activo, pageable);
    }

    @GetMapping("/usuarios/{id}")
    @PreAuthorize("hasAnyAuthority('GESTIONAR_USUARIOS', 'SUPERVISAR')")
    public UsuarioResponse obtener(@PathVariable Long id) {
        return usuarioService.obtener(id);
    }

    @PostMapping("/usuarios")
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse crear(@Valid @RequestBody UsuarioCrearRequest datos, Authentication auth) {
        return usuarioService.crear(datos, auth.getName());
    }

    @PutMapping("/usuarios/{id}")
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    public UsuarioResponse editar(@PathVariable Long id, @Valid @RequestBody UsuarioEditarRequest datos, Authentication auth) {
        return usuarioService.editar(id, datos, auth.getName());
    }

    @PatchMapping("/usuarios/{id}/estado")
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    public UsuarioResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest datos, Authentication auth) {
        return usuarioService.cambiarEstado(id, datos.activo(), auth.getName());
    }
}
