package com.sippina.gob.mx.reporte;

import java.util.List;

/**
 * Todo lo que necesita la pantalla de Reportes, ya sumado por PostgreSQL.
 * El frontend solo dibuja: no calcula nada.
 *
 * Importante: "nna" son ATENCIONES, no personas únicas. Si una niña asistió
 * a 3 actividades, cuenta 3 veces (el formato no lleva padrón con nombres).
 */
public record ReporteProespinnaResponse(
        Filtros filtros,
        Resumen resumen,
        List<RangoEdad> poblacion,
        List<Grupo> porObjetivo,
        List<Grupo> porEstrategia,
        List<Mes> porMes,
        List<AvanceSecretaria> avanceSecretarias,
        List<CoberturaObjetivo> coberturaAcciones,
        List<Grupo> municipios,
        List<Grupo> colaboracion,
        long otrasAsociadas,
        List<Grupo> porCobertura) {

    /** Filtros que REALMENTE se aplicaron (a un USUARIO siempre se le fija su secretaría). */
    public record Filtros(String alcance, Integer anio, Integer trimestre, Long secretariaId, Long objetivoId) {
    }

    public record Resumen(long acciones, long nna, long actividades,
                          long secretariasQueReportaron, long secretariasActivas,
                          long accionesPuntualesAtendidas, long accionesPuntualesTotal,
                          long municipiosAtendidos, long municipiosTotal) {
    }

    /** Un rango de edad con mujeres y hombres: "0-5", "6-8", "9-11", "12-14", "15-17". */
    public record RangoEdad(String rango, long mujeres, long hombres) {
    }

    /**
     * Fila genérica de una gráfica: id, clave, nombre, cuántas acciones y cuántas atenciones a NNA.
     * En municipios nna es null: el formato no desglosa NNA por municipio, y una acción en 3 municipios
     * los triplicaría.
     */
    public record Grupo(Long id, String clave, String nombre, long acciones, Long nna) {
    }

    public record Mes(int mes, long acciones, long nna) {
    }

    /** Estado de entrega de cada secretaría (no depende del alcance: muestra todo menos lo que no existe). */
    public record AvanceSecretaria(Long id, String nombre, String siglas,
                                   long aprobados, long porRevisar, long observados, long borradores) {
    }

    public record CoberturaObjetivo(String clave, String nombre, long atendidas, long total) {
    }
}
