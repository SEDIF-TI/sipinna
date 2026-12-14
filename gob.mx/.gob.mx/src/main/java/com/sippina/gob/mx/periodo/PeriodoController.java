package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.comun.EstadoRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Trimestres de captura: el administrador los abre y cierra.
 *
 * Consultar (GET): quien opera (GESTIONAR_PERIODOS) y el superadministrador, que supervisa en solo lectura.
 * Modificar (POST/PUT/PATCH/DELETE): solo quien opera.
 */
@RestController
@RequestMapping("/api/periodos")
public class PeriodoController {

    private final PeriodoService periodoService;

    public PeriodoController(PeriodoService periodoService) {
        this.periodoService = periodoService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('GESTIONAR_PERIODOS', 'SUPERVISAR')")
    public List<PeriodoResponse> listar() {
        return periodoService.listar();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('GESTIONAR_PERIODOS')")
    @ResponseStatus(HttpStatus.CREATED)
    public PeriodoResponse crear(@Valid @RequestBody PeriodoRequest datos, Authentication auth) {
        return periodoService.crear(datos, auth.getName());
    }

    /** { "activo": true } abre el periodo, { "activo": false } lo cierra. */
    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAuthority('GESTIONAR_PERIODOS')")
    public PeriodoResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest datos, Authentication auth) {
        return periodoService.cambiarEstado(id, datos.activo(), auth.getName());
    }
}
