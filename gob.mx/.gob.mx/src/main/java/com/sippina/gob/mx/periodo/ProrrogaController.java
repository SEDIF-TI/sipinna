package com.sippina.gob.mx.periodo;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Prórrogas de un periodo: dejan a una secretaría (o a todas) capturar un trimestre cerrado
 * hasta una fecha límite. Las administra quien gestiona periodos; el superadministrador las ve.
 */
@RestController
@RequestMapping("/api/periodos/{periodoId}/prorrogas")
public class ProrrogaController {

    private final ProrrogaService prorrogaService;

    public ProrrogaController(ProrrogaService prorrogaService) {
        this.prorrogaService = prorrogaService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('GESTIONAR_PERIODOS', 'SUPERVISAR')")
    public List<ProrrogaResponse> listar(@PathVariable Long periodoId) {
        return prorrogaService.listar(periodoId);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('GESTIONAR_PERIODOS')")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ProrrogaResponse> crear(@PathVariable Long periodoId,
                                        @Valid @RequestBody ProrrogaRequest datos, Authentication auth) {
        return prorrogaService.crear(periodoId, datos, auth.getName());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('GESTIONAR_PERIODOS')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long periodoId, @PathVariable Long id, Authentication auth) {
        prorrogaService.eliminar(id, auth.getName());
    }
}
