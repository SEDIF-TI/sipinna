package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.AvanceSecretaria;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Grupo;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Mes;

import java.util.List;

/**
 * Todo lo que necesita la pantalla de Reportes del Programa Especial NNA, ya sumado por PostgreSQL.
 * Reutiliza Grupo, Mes y AvanceSecretaria del reporte PROESPINNA para que el frontend
 * pueda usar los mismos componentes de gráfica en los dos programas.
 *
 * Igual que en PROESPINNA, "nna" son ATENCIONES, no personas únicas.
 */
public record ReporteEspecialResponse(
        Filtros filtros,
        Resumen resumen,
        List<Edad> porEdad,
        List<GrupoEdad> porGrupoEdad,
        List<Grupo> porEstrategia,
        List<CoberturaEstrategia> coberturaLineas,
        List<Grupo> lineasMasAtendidas,
        List<Mes> porMes,
        List<AvanceSecretaria> avanceSecretarias,
        List<Grupo> municipios,
        List<Grupo> colaboracion,
        List<Grupo> porCobertura) {

    /** Filtros que REALMENTE se aplicaron (a un capturista siempre se le fija su secretaría). */
    public record Filtros(String alcance, Integer anio, Integer trimestre, Long secretariaId, Long estrategiaId) {
    }

    /**
     * Tarjetas de arriba.
     * - poblacionAtendida: suma de la columna "Población atendida" que escribe la dependencia.
     * - nna: suma del desglose por edad (columna "Total de NNA beneficiados").
     *   Pueden diferir: la población atendida puede incluir adultos (madres, padres, docentes).
     * - poblacionPotencial: solo suma los registros que sí la reportaron; los "No disponible" se cuentan aparte.
     */
    public record Resumen(long registros, long nna, long poblacionAtendida,
                          long poblacionPotencial, long registrosSinPotencial,
                          long secretariasQueReportaron, long secretariasActivas,
                          long lineasAtendidas, long lineasTotal,
                          long municipiosAtendidos, long municipiosTotal) {
    }

    /** Una edad exacta (0 a 17) con mujeres y hombres. Siempre llegan las 18 edades, aunque sea en 0. */
    public record Edad(int edad, long mujeres, long hombres) {
    }

    /** Los 4 grupos del formato oficial: Niñas 0-11, Adolescentes mujeres 12-17, Niños 0-11, Adolescentes hombres 12-17. */
    public record GrupoEdad(String clave, String nombre, long nna) {
    }

    /** Cuántas líneas de acción de cada estrategia ya tienen al menos un registro. */
    public record CoberturaEstrategia(String clave, String nombre, long atendidas, long total) {
    }
}
