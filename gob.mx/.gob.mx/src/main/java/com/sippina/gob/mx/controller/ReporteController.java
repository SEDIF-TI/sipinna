package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.ReporteProespinnaResponse;
import com.sippina.gob.mx.service.ReporteService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Datos para las gráficas de Reportes, ya sumados.
 * - Con VER_REPORTES (Ejecutiva): todas las secretarías, con filtro opcional.
 * - Con CAPTURAR (secretaría): siempre solo la suya, aunque pida otra.
 */
@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    /** Ej: /api/reportes/proespinna?alcance=aprobados&anio=2026&trimestre=4&secretariaId=3&objetivoId=1 */
    @GetMapping("/proespinna")
    @PreAuthorize("hasAnyAuthority('VER_REPORTES', 'CAPTURAR')")
    public ReporteProespinnaResponse proespinna(@RequestParam(defaultValue = "aprobados") String alcance,
                                                @RequestParam(required = false) Integer anio,
                                                @RequestParam(required = false) Integer trimestre,
                                                @RequestParam(required = false) Long secretariaId,
                                                @RequestParam(required = false) Long objetivoId,
                                                Authentication auth) {
        boolean global = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("VER_REPORTES"));
        return reporteService.proespinna(auth.getName(), global, alcance, anio, trimestre, secretariaId, objetivoId);
    }
}
