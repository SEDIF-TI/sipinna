package com.sippina.gob.mx.reporte;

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

/**
 * Datos para las gráficas de Reportes (ya sumados) y descarga del formato oficial en Excel,
 * para los dos programas: PROESPINNA y Programa Especial NNA.
 * - Con VER_REPORTES (Ejecutiva): todas las secretarías, con filtro opcional.
 * - Con CAPTURAR (secretaría): siempre solo la suya, aunque pida otra.
 */
@RestController
@RequestMapping("/api/reportes")
@PreAuthorize("hasAnyAuthority('VER_REPORTES', 'CAPTURAR')")
public class ReporteController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ReporteService reporteService;
    private final ExcelProespinnaService excelService;
    private final ReporteEspecialService reporteEspecialService;
    private final ExcelEspecialService excelEspecialService;

    public ReporteController(ReporteService reporteService, ExcelProespinnaService excelService,
                             ReporteEspecialService reporteEspecialService, ExcelEspecialService excelEspecialService) {
        this.reporteService = reporteService;
        this.excelService = excelService;
        this.reporteEspecialService = reporteEspecialService;
        this.excelEspecialService = excelEspecialService;
    }

    // ---------- PROESPINNA ----------

    /** Ej: /api/reportes/proespinna?alcance=aprobados&anio=2026&trimestre=4&secretariaId=3&objetivoId=1 */
    @GetMapping("/proespinna")
    public ReporteProespinnaResponse proespinna(@RequestParam(defaultValue = "aprobados") String alcance,
                                                @RequestParam(required = false) Integer anio,
                                                @RequestParam(required = false) Integer trimestre,
                                                @RequestParam(required = false) Long secretariaId,
                                                @RequestParam(required = false) Long objetivoId,
                                                Authentication auth) {
        return reporteService.proespinna(auth.getName(), global(auth), alcance, anio, trimestre, secretariaId, objetivoId);
    }

    /** Ej: /api/reportes/proespinna/excel?alcance=aprobados&anio=2026&trimestre=4 */
    @GetMapping("/proespinna/excel")
    public ResponseEntity<byte[]> excel(@RequestParam(defaultValue = "aprobados") String alcance,
                                        @RequestParam(required = false) Integer anio,
                                        @RequestParam(required = false) Integer trimestre,
                                        @RequestParam(required = false) Long secretariaId,
                                        @RequestParam(required = false) Long objetivoId,
                                        Authentication auth) {
        byte[] archivo = excelService.generar(auth.getName(), global(auth), alcance, anio, trimestre, secretariaId, objetivoId);
        return descarga(archivo, nombre("PROESPINNA", alcance, anio, trimestre));
    }

    /**
     * Informe de Acciones de PROESPINNA: servicios prestados por dependencia, con su tabla de actividades.
     * Ej: /api/reportes/proespinna/servicios?anio=2026&trimestre=1   (sin trimestre = Informe Anual)
     */
    @GetMapping("/proespinna/servicios")
    public ServiciosPrestadosResponse serviciosProespinna(@RequestParam(defaultValue = "aprobados") String alcance,
                                                          @RequestParam(required = false) Integer anio,
                                                          @RequestParam(required = false) Integer trimestre,
                                                          @RequestParam(required = false) Long secretariaId,
                                                          Authentication auth) {
        return reporteService.servicios(auth.getName(), global(auth), alcance, anio, trimestre, secretariaId);
    }

    // ---------- Programa Especial NNA ----------

    /** Ej: /api/reportes/especial?alcance=aprobados&anio=2026&trimestre=4&secretariaId=3&estrategiaId=1 */
    @GetMapping("/especial")
    public ReporteEspecialResponse especial(@RequestParam(defaultValue = "aprobados") String alcance,
                                            @RequestParam(required = false) Integer anio,
                                            @RequestParam(required = false) Integer trimestre,
                                            @RequestParam(required = false) Long secretariaId,
                                            @RequestParam(required = false) Long estrategiaId,
                                            Authentication auth) {
        return reporteEspecialService.especial(auth.getName(), global(auth), alcance, anio, trimestre, secretariaId, estrategiaId);
    }

    /** Ej: /api/reportes/especial/excel?alcance=aprobados&anio=2026&trimestre=4 */
    @GetMapping("/especial/excel")
    public ResponseEntity<byte[]> excelEspecial(@RequestParam(defaultValue = "aprobados") String alcance,
                                                @RequestParam(required = false) Integer anio,
                                                @RequestParam(required = false) Integer trimestre,
                                                @RequestParam(required = false) Long secretariaId,
                                                @RequestParam(required = false) Long estrategiaId,
                                                Authentication auth) {
        byte[] archivo = excelEspecialService.generar(auth.getName(), global(auth), alcance, anio, trimestre,
                secretariaId, estrategiaId);
        return descarga(archivo, nombre("Programa_Especial_NNA", alcance, anio, trimestre));
    }

    /**
     * Informe de acciones: servicios prestados por dependencia (todas las participantes, aunque vayan en 0),
     * por mes y por grupo de edad, con sus actividades. Sin trimestre = informe anual.
     * Ej: /api/reportes/especial/servicios?anio=2026&trimestre=2
     */
    @GetMapping("/especial/servicios")
    public ServiciosPrestadosResponse serviciosEspecial(@RequestParam(defaultValue = "aprobados") String alcance,
                                                        @RequestParam(required = false) Integer anio,
                                                        @RequestParam(required = false) Integer trimestre,
                                                        @RequestParam(required = false) Long secretariaId,
                                                        Authentication auth) {
        return reporteEspecialService.servicios(auth.getName(), global(auth), alcance, anio, trimestre, secretariaId);
    }

    // ---------- utilidades ----------

    private static boolean global(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("VER_REPORTES"));
    }

    /** El alcance ya se validó al generar, así que solo puede ser "aprobados" o "enviados". */
    private static String nombre(String programa, String alcance, Integer anio, Integer trimestre) {
        return programa + "_" + (anio == null ? "todos" : anio) + (trimestre == null ? "" : "_T" + trimestre)
                + "_" + ReporteComun.normalizarAlcance(alcance) + ".xlsx";
    }

    private static ResponseEntity<byte[]> descarga(byte[] archivo, String nombre) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .contentType(XLSX)
                .body(archivo);
    }
}
