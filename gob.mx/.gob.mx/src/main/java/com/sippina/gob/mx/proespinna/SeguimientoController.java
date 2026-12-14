package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.DecisionRequest;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.ResumenSeguimientoResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;


/**
 * Bandeja de revisión del administrador y del superadmin.
 *
 * Consultar (GET): quien opera (DAR_SEGUIMIENTO) y el superadministrador, que supervisa en solo lectura.
 * Modificar (POST/PUT/PATCH/DELETE): solo quien opera.
 */
@RestController
@RequestMapping("/api/seguimiento")
public class SeguimientoController {

    private final SeguimientoService seguimientoService;

    public SeguimientoController(SeguimientoService seguimientoService) {
        this.seguimientoService = seguimientoService;
    }

    /**
     * Bandeja paginada. Filtros opcionales: ?periodoId=1&secretariaId=2&estatus=ENVIADO&q=texto
     * Paginación: ?page=0&size=10&sort=fechaEnvio,desc
     */
    @GetMapping("/registros")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public PaginaResponse<RegistroProespinnaResponse> bandeja(
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) Long secretariaId,
            @RequestParam(required = false) String estatus,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "fechaEnvio", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication auth) {
        return seguimientoService.bandeja(periodoId, secretariaId, estatus, q, supervisa(auth), pageable);
    }

    @GetMapping("/registros/{id}")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public DetalleSeguimientoResponse detalle(@PathVariable Long id, Authentication auth) {
        return seguimientoService.detalle(id, supervisa(auth));
    }

    @GetMapping("/resumen")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public ResumenSeguimientoResponse resumen(@RequestParam(required = false) Long periodoId) {
        return seguimientoService.resumen(periodoId);
    }

    /** Cuerpo opcional: { "comentario": "..." } */
    @PostMapping("/registros/{id}/aprobar")
    @PreAuthorize("hasAuthority('DAR_SEGUIMIENTO')")
    public DetalleSeguimientoResponse aprobar(@PathVariable Long id,
                                              @Valid @RequestBody(required = false) DecisionRequest datos,
                                              Authentication auth) {
        return seguimientoService.aprobar(id, datos == null ? null : datos.comentario(), auth.getName());
    }

    /** Cuerpo obligatorio: { "comentario": "Qué debe corregir" } */
    @PostMapping("/registros/{id}/observar")
    @PreAuthorize("hasAuthority('DAR_SEGUIMIENTO')")
    public DetalleSeguimientoResponse observar(@PathVariable Long id,
                                               @Valid @RequestBody(required = false) DecisionRequest datos,
                                               Authentication auth) {
        return seguimientoService.observar(id, datos == null ? null : datos.comentario(), auth.getName());
    }

    /** El superadministrador (permiso SUPERVISAR) ve también los borradores; el administrador, no. */
    private static boolean supervisa(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> "SUPERVISAR".equals(a.getAuthority()));
    }
}
