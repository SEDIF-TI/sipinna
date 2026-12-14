package com.sippina.gob.mx.especial;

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
 * Bandeja y decisiones de la Ejecutiva sobre el Programa Especial.
 *
 * Consultar (GET): quien opera (DAR_SEGUIMIENTO) y el superadministrador, que supervisa en solo lectura.
 * Modificar (POST/PUT/PATCH/DELETE): solo quien opera.
 */
@RestController
@RequestMapping("/api/seguimiento/especial")
public class SeguimientoEspecialController {

    private final SeguimientoEspecialService seguimientoService;

    public SeguimientoEspecialController(SeguimientoEspecialService seguimientoService) {
        this.seguimientoService = seguimientoService;
    }

    /** Ej: ?periodoId=1&secretariaId=3&estatus=ENVIADO&estrategiaId=1&q=consulta&page=0&size=10 */
    @GetMapping("/registros")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public PaginaResponse<RegistroEspecialResponse> bandeja(
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) Long secretariaId,
            @RequestParam(required = false) String estatus,
            @RequestParam(required = false) Long estrategiaId,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "fechaEnvio", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication auth) {
        return seguimientoService.bandeja(periodoId, secretariaId, estatus, estrategiaId, q, supervisa(auth), pageable);
    }

    @GetMapping("/registros/{id}")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public DetalleEspecialResponse detalle(@PathVariable Long id, Authentication auth) {
        return seguimientoService.detalle(id, supervisa(auth));
    }

    @GetMapping("/resumen")
    @PreAuthorize("hasAnyAuthority('DAR_SEGUIMIENTO', 'SUPERVISAR')")
    public ResumenSeguimientoResponse resumen(@RequestParam(required = false) Long periodoId) {
        return seguimientoService.resumen(periodoId);
    }

    @PostMapping("/registros/{id}/aprobar")
    @PreAuthorize("hasAuthority('DAR_SEGUIMIENTO')")
    public DetalleEspecialResponse aprobar(@PathVariable Long id,
                                           @Valid @RequestBody(required = false) DecisionRequest datos,
                                           Authentication auth) {
        return seguimientoService.aprobar(id, datos == null ? null : datos.comentario(), auth.getName());
    }

    @PostMapping("/registros/{id}/observar")
    @PreAuthorize("hasAuthority('DAR_SEGUIMIENTO')")
    public DetalleEspecialResponse observar(@PathVariable Long id,
                                            @Valid @RequestBody(required = false) DecisionRequest datos,
                                            Authentication auth) {
        return seguimientoService.observar(id, datos == null ? null : datos.comentario(), auth.getName());
    }

    /** El superadministrador (permiso SUPERVISAR) ve también los borradores; el administrador, no. */
    private static boolean supervisa(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> "SUPERVISAR".equals(a.getAuthority()));
    }
}
