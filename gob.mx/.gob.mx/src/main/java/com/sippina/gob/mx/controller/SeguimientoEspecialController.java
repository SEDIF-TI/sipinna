package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.DecisionRequest;
import com.sippina.gob.mx.dto.DetalleEspecialResponse;
import com.sippina.gob.mx.dto.PaginaResponse;
import com.sippina.gob.mx.dto.RegistroEspecialResponse;
import com.sippina.gob.mx.dto.ResumenSeguimientoResponse;
import com.sippina.gob.mx.service.SeguimientoEspecialService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Bandeja y decisiones de la Ejecutiva sobre el Programa Especial. */
@RestController
@RequestMapping("/api/seguimiento/especial")
@PreAuthorize("hasAuthority('DAR_SEGUIMIENTO')")
public class SeguimientoEspecialController {

    private final SeguimientoEspecialService seguimientoService;

    public SeguimientoEspecialController(SeguimientoEspecialService seguimientoService) {
        this.seguimientoService = seguimientoService;
    }

    /** Ej: ?periodoId=1&secretariaId=3&estatus=ENVIADO&estrategiaId=1&q=consulta&page=0&size=10 */
    @GetMapping("/registros")
    public PaginaResponse<RegistroEspecialResponse> bandeja(
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) Long secretariaId,
            @RequestParam(required = false) String estatus,
            @RequestParam(required = false) Long estrategiaId,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "fechaEnvio", direction = Sort.Direction.DESC) Pageable pageable) {
        return seguimientoService.bandeja(periodoId, secretariaId, estatus, estrategiaId, q, pageable);
    }

    @GetMapping("/registros/{id}")
    public DetalleEspecialResponse detalle(@PathVariable Long id) {
        return seguimientoService.detalle(id);
    }

    @GetMapping("/resumen")
    public ResumenSeguimientoResponse resumen(@RequestParam(required = false) Long periodoId) {
        return seguimientoService.resumen(periodoId);
    }

    @PostMapping("/registros/{id}/aprobar")
    public DetalleEspecialResponse aprobar(@PathVariable Long id,
                                           @Valid @RequestBody(required = false) DecisionRequest datos,
                                           Authentication auth) {
        return seguimientoService.aprobar(id, datos == null ? null : datos.comentario(), auth.getName());
    }

    @PostMapping("/registros/{id}/observar")
    public DetalleEspecialResponse observar(@PathVariable Long id,
                                            @Valid @RequestBody(required = false) DecisionRequest datos,
                                            Authentication auth) {
        return seguimientoService.observar(id, datos == null ? null : datos.comentario(), auth.getName());
    }
}
