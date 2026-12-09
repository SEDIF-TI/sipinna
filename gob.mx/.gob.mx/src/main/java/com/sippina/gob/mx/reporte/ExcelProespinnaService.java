package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.proespinna.BeneficiariosProespinna;
import com.sippina.gob.mx.proespinna.RegistroProespinna;
import com.sippina.gob.mx.reporte.ExcelComun.Estilos;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import static com.sippina.gob.mx.reporte.ExcelComun.*;

/**
 * Exporta los registros PROESPINNA con el MISMO acomodo del Excel oficial
 * "Seguimiento PROESPINNA 2026" (columnas A a W), más 3 columnas de control (X a Z).
 *
 * Hojas:
 *  1. Seguimiento: un renglón por registro, encabezado en 2 filas como el formato oficial.
 *  2. Totales por dependencia: acciones, actividades y NNA por secretaría.
 *  3. Filtros: qué se exportó, cuándo y quién (para que el archivo se explique solo).
 *
 * Estilos, celdas e impresión vienen de ExcelComun (compartido con el Excel del Programa Especial).
 */
@Service
public class ExcelProespinnaService {

    private final ReporteService reporteService;

    public ExcelProespinnaService(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    /** Transacción abierta mientras se arma el archivo: municipios y asociadas se leen aquí (son LAZY). */
    @Transactional(readOnly = true)
    public byte[] generar(String username, boolean global, String alcance,
                          Integer anio, Integer trimestre, Long secretariaId, Long objetivoId) {
        List<RegistroProespinna> registros =
                reporteService.registros(username, global, alcance, anio, trimestre, secretariaId, objetivoId);

        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            Estilos e = new Estilos(wb);
            hojaSeguimiento(wb, e, registros);
            hojaTotales(wb, e, registros);
            hojaFiltros(wb, e, username, alcance, anio, trimestre, secretariaId, objetivoId, registros.size());
            // Calcula y guarda el resultado de las fórmulas =SUM(...) para que se vean aunque el visor no recalcule
            wb.getCreationHelper().createFormulaEvaluator().evaluateAll();
            wb.write(salida);
            return salida.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException("No se pudo generar el Excel", ex);
        }
    }

    // ---------- Hoja 1: el formato oficial ----------

    private void hojaSeguimiento(XSSFWorkbook wb, Estilos e, List<RegistroProespinna> registros) {
        Sheet hoja = wb.createSheet("Seguimiento");

        Row titulo = hoja.createRow(0);
        titulo.setHeightInPoints(30);
        celda(titulo, 0, "SEGUIMIENTO AL PROGRAMA ESTATAL DE PROTECCIÓN DE NIÑAS, NIÑOS Y ADOLESCENTES DEL ESTADO DE PUEBLA", e.titulo);
        hoja.addMergedRegion(new CellRangeAddress(0, 0, 0, 22));

        Row fila2 = hoja.createRow(1);
        Row fila3 = hoja.createRow(2);
        fila2.setHeightInPoints(80);
        fila3.setHeightInPoints(20);
        // Columnas de una sola celda que ocupan las filas 2 y 3 (combinadas en vertical)
        String[][] simples = {
                {"0", "No."}, {"1", "Dependencia"}, {"2", "Dependencia Asociada"}, {"3", "Estrategia"},
                {"4", "Acción puntual coordinada por la Secretaría Ejecutiva del SIPINNA del Edo. Puebla"},
                {"5", "Nombre del Programa o Actividad"}, {"6", "Descripción de Actividades Realizadas"},
                {"7", "Número de Actividades Realizadas (Jornadas, talleres, campañas, cursos, capacitaciones, pláticas, foros)"},
                {"8", "COBERTURA ESTATAL o MUNICIPAL (si es municipal, listado de municipios atendidos)"},
                {"21", "Total de NNA"}, {"22", "Comentarios"}};
        for (String[] c : simples) {
            simple(hoja, fila2, fila3, e.encabezado, Integer.parseInt(c[0]), c[1]);
        }
        // Grupos con subtítulos en la fila 3
        grupo(hoja, fila2, fila3, e.encabezado, 9, "Periodo", "Fecha de Inicio", "Fecha de Conclusión");
        grupo(hoja, fila2, fila3, e.encabezado, 11, "Niñas", "0-5 años", "6-8 años", "9-11 años");
        grupo(hoja, fila2, fila3, e.encabezado, 14, "Adolescentes Mujeres", "12-14 años", "15-17 años");
        grupo(hoja, fila2, fila3, e.encabezado, 16, "Niños", "0-5 años", "6-8 años", "9-11 años");
        grupo(hoja, fila2, fila3, e.encabezado, 19, "Adolescentes Hombres", "12-14 años", "15-17 años");
        // Columnas de control del sistema (no están en el formato oficial)
        String[] control = {"Mes reportado", "Estatus", "Folio SIPINNA"};
        for (int i = 0; i < control.length; i++) {
            simple(hoja, fila2, fila3, e.encabezadoControl, 23 + i, control[i]);
        }

        int r = 3;
        int numero = 1;
        for (RegistroProespinna reg : registros) {
            Row fila = hoja.createRow(r);
            int excel = r + 1; // número de fila como lo ve Excel (empieza en 1)
            BeneficiariosProespinna b = reg.getBeneficiarios();
            numeroCelda(fila, 0, numero++, e.numero);
            celda(fila, 1, reg.getSecretaria().getNombre(), e.texto);
            celda(fila, 2, asociadas(reg), e.texto);
            celda(fila, 3, reg.getEstrategia().getClave() + " " + reg.getEstrategia().getDescripcion(), e.texto);
            celda(fila, 4, reg.getAccionPuntual(), e.texto);
            celda(fila, 5, reg.getNombreActividad(), e.texto);
            celda(fila, 6, reg.getDescripcion(), e.texto);
            numeroCelda(fila, 7, reg.getNumeroActividades(), e.numero);
            celda(fila, 8, cobertura(reg), e.texto);
            fecha(fila, 9, reg.getFechaInicio(), e.fecha);
            fecha(fila, 10, reg.getFechaConclusion(), e.fecha);
            int[] poblacion = {b.getNinas0a5(), b.getNinas6a8(), b.getNinas9a11(),
                    b.getAdolescentesMujeres12a14(), b.getAdolescentesMujeres15a17(),
                    b.getNinos0a5(), b.getNinos6a8(), b.getNinos9a11(),
                    b.getAdolescentesHombres12a14(), b.getAdolescentesHombres15a17()};
            for (int i = 0; i < poblacion.length; i++) {
                numeroCelda(fila, 11 + i, poblacion[i], e.numero);
            }
            formula(fila, 21, "SUM(L" + excel + ":U" + excel + ")", e.total);
            celda(fila, 22, reg.getComentarios() == null || reg.getComentarios().isBlank() ? "No aplica" : reg.getComentarios(), e.texto);
            celda(fila, 23, reg.getMesReportado() == null ? "" : MESES[reg.getMesReportado() - 1], e.texto);
            celda(fila, 24, textoEstatus(reg.getEstatus()), e.texto);
            numeroCelda(fila, 25, reg.getId(), e.numero);
            fila.setHeightInPoints(altoFila(reg));
            r++;
        }

        // Renglón de totales (sumas de las columnas numéricas)
        if (!registros.isEmpty()) {
            Row total = hoja.createRow(r);
            celda(total, 0, "TOTAL", e.total);
            hoja.addMergedRegion(new CellRangeAddress(r, r, 0, 6));
            for (int col = 7; col <= 21; col++) {
                if (col >= 8 && col <= 10) {
                    celda(total, col, "", e.total);
                    continue;
                }
                String letra = letra(col);
                formula(total, col, "SUM(" + letra + "4:" + letra + r + ")", e.total);
            }
        } else {
            celda(hoja.createRow(r), 0, "No hay registros con estos filtros.", e.texto);
        }

        anchos(hoja, 6, 28, 28, 45, 45, 30, 50, 16, 26, 13, 13, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 25, 13, 13, 10);
        hoja.createFreezePane(2, 3); // fijas: No. + Dependencia y los encabezados
        hoja.setAutoFilter(new CellRangeAddress(2, Math.max(2, r - 1), 0, 25));
        paraImprimir(hoja, "2:3");
    }

    /** Alto estimado según el texto más largo de la fila (ver ExcelComun.altoFila). */
    private static float altoFila(RegistroProespinna reg) {
        String[] textos = {reg.getEstrategia().getClave() + " " + reg.getEstrategia().getDescripcion(),
                reg.getAccionPuntual(), reg.getDescripcion(), reg.getNombreActividad(), cobertura(reg),
                asociadas(reg), reg.getComentarios() == null ? "" : reg.getComentarios()};
        return ExcelComun.altoFila(textos, new int[]{50, 50, 55, 33, 28, 31, 27});
    }

    // ---------- Hoja 2: totales por dependencia (como la lámina "Total por dependencia") ----------

    private void hojaTotales(XSSFWorkbook wb, Estilos e, List<RegistroProespinna> registros) {
        Sheet hoja = wb.createSheet("Totales por dependencia");
        Row enc = hoja.createRow(0);
        String[] titulos = {"No.", "Dependencia", "Acciones registradas", "Actividades realizadas", "Total de NNA"};
        for (int i = 0; i < titulos.length; i++) {
            celda(enc, i, titulos[i], e.encabezado);
        }
        enc.setHeightInPoints(32);

        Map<String, List<RegistroProespinna>> porSecretaria = registros.stream().collect(
                Collectors.groupingBy(x -> x.getSecretaria().getNombre(), TreeMap::new, Collectors.toList()));
        int r = 1;
        for (Map.Entry<String, List<RegistroProespinna>> g : porSecretaria.entrySet()) {
            Row fila = hoja.createRow(r);
            numeroCelda(fila, 0, r, e.numero);
            celda(fila, 1, g.getKey(), e.texto);
            numeroCelda(fila, 2, g.getValue().size(), e.numero);
            numeroCelda(fila, 3, g.getValue().stream().mapToInt(RegistroProespinna::getNumeroActividades).sum(), e.numero);
            numeroCelda(fila, 4, g.getValue().stream().mapToInt(RegistroProespinna::getTotalNna).sum(), e.numero);
            r++;
        }
        Row total = hoja.createRow(r);
        celda(total, 0, "", e.total);
        celda(total, 1, "TOTAL", e.total);
        for (int col = 2; col <= 4; col++) {
            String letra = letra(col);
            formula(total, col, r > 1 ? "SUM(" + letra + "2:" + letra + r + ")" : "0", e.total);
        }
        anchos(hoja, 6, 60, 18, 18, 14);
        hoja.createFreezePane(0, 1);
        paraImprimir(hoja, "1:1");
    }

    // ---------- Hoja 3: de qué es este archivo ----------

    private void hojaFiltros(XSSFWorkbook wb, Estilos e, String username, String alcance, Integer anio,
                             Integer trimestre, Long secretariaId, Long objetivoId, int total) {
        Sheet hoja = wb.createSheet("Filtros");
        String[][] datos = {
                {"Generado", LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))},
                {"Generado por", username},
                {"Registros incluidos", "aprobados".equalsIgnoreCase(alcance == null ? "aprobados" : alcance.trim())
                        ? "Solo aprobados" : "Todos los enviados (incluye por revisar y observados)"},
                {"Año", anio == null ? "Todos" : String.valueOf(anio)},
                {"Trimestre", trimestre == null ? "Todos" : String.valueOf(trimestre)},
                {"Secretaría (id)", secretariaId == null ? "Todas" : String.valueOf(secretariaId)},
                {"Objetivo (id)", objetivoId == null ? "Todos" : String.valueOf(objetivoId)},
                {"Total de registros", String.valueOf(total)},
                {"Nota", "El Total de NNA cuenta atenciones: una misma niña, niño o adolescente puede contarse "
                        + "más de una vez si participó en varias actividades."}};
        for (int i = 0; i < datos.length; i++) {
            Row fila = hoja.createRow(i);
            celda(fila, 0, datos[i][0], e.encabezadoControl);
            celda(fila, 1, datos[i][1], e.texto);
        }
        hoja.setColumnWidth(0, 22 * 256);
        hoja.setColumnWidth(1, 90 * 256);
    }

    // ---------- textos ----------

    private static String asociadas(RegistroProespinna r) {
        String texto = r.getDependenciaAsociada();
        return texto == null || texto.isBlank() ? "No aplica" : texto;
    }

    private static String cobertura(RegistroProespinna r) {
        if (r.getCobertura() == Cobertura.ESTATAL) {
            return "Estatal";
        }
        String municipios = r.getMunicipios().stream().map(Municipio::getNombre).sorted().collect(Collectors.joining(", "));
        return municipios.isEmpty() ? "Municipal" : "Municipal: " + municipios;
    }

}
