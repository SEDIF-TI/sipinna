package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.comun.EstadoRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Solo la Secretaría Ejecutiva (rol ADMINISTRADOR, permiso GESTIONAR_PERIODOS) abre y cierra trimestres. */
@RestController
@RequestMapping("/api/periodos")
@PreAuthorize("hasAuthority('GESTIONAR_PERIODOS')")
public class PeriodoController {

    private final PeriodoService periodoService;

    public PeriodoController(PeriodoService periodoService) {
        this.periodoService = periodoService;
    }

    @GetMapping
    public List<PeriodoResponse> listar() {
        return periodoService.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PeriodoResponse crear(@Valid @RequestBody PeriodoRequest datos, Authentication auth) {
        return periodoService.crear(datos, auth.getName());
    }

    /** { "activo": true } abre el periodo, { "activo": false } lo cierra. */
    @PatchMapping("/{id}/estado")
    public PeriodoResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest datos, Authentication auth) {
        return periodoService.cambiarEstado(id, datos.activo(), auth.getName());
    }
}
