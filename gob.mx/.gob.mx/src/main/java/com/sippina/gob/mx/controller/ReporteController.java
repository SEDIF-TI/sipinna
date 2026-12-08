package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.ReporteProespinnaResponse;
import com.sippina.gob.mx.service.ExcelProespinnaService;
import com.sippina.gob.mx.service.ReporteService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

/**
 * Datos para las gráficas de Reportes, ya sumados.
 * - Con VER_REPORTES (Ejecutiva): todas las secretarías, con filtro opcional.
 * - Con CAPTURAR (secretaría): siempre solo la suya, aunque pida otra.
 */
@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ReporteService reporteService;
    private final ExcelProespinnaService excelService;

    public ReporteController(ReporteService reporteService, ExcelProespinnaService excelService) {
        this.reporteService = reporteService;
        this.excelService = excelService;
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

    /**
     * Descarga el formato oficial en Excel con los mismos filtros que las gráficas.
     * Ej: /api/reportes/proespinna/excel?alcance=aprobados&anio=2026&trimestre=4
     */
    @GetMapping("/proespinna/excel")
    @PreAuthorize("hasAnyAuthority('VER_REPORTES', 'CAPTURAR')")
    public ResponseEntity<byte[]> excel(@RequestParam(defaultValue = "aprobados") String alcance,
                                        @RequestParam(required = false) Integer anio,
                                        @RequestParam(required = false) Integer trimestre,
                                        @RequestParam(required = false) Long secretariaId,
                                        @RequestParam(required = false) Long objetivoId,
                                        Authentication auth) {
        boolean global = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("VER_REPORTES"));
        byte[] archivo = excelService.generar(auth.getName(), global, alcance, anio, trimestre, secretariaId, objetivoId);

        // El alcance ya se validó al generar, así que solo puede ser "aprobados" o "enviados"
        String nombre = "PROESPINNA_" + (anio == null ? "todos" : anio) + (trimestre == null ? "" : "_T" + trimestre)
                + "_" + alcance.trim().toLowerCase(Locale.ROOT) + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .contentType(XLSX)
                .body(archivo);
    }
}
