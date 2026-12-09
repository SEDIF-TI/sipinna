package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.proespinna.BeneficiariosProespinna;
import com.sippina.gob.mx.proespinna.RegistroProespinna;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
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

/**
 * Exporta los registros PROESPINNA con el MISMO acomodo del Excel oficial
 * "Seguimiento PROESPINNA 2026" (columnas A a W), más 3 columnas de control (X a Z).
 *
 * Hojas:
 *  1. Seguimiento: un renglón por registro, encabezado en 2 filas como el formato oficial.
 *  2. Totales por dependencia: acciones, actividades y NNA por secretaría.
 *  3. Filtros: qué se exportó, cuándo y quién (para que el archivo se explique solo).
 *
 * Nota de seguridad: los textos se escriben con setCellValue(String), así Excel los guarda
 * como texto y nunca como fórmula, aunque el capturista escriba "=algo".
 */
@Service
public class ExcelProespinnaService {

    private static final String[] MESES = {"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
            "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"};
    private static final byte[] GUINDA = {(byte) 0x8B, (byte) 0x1E, (byte) 0x3F};
    private static final byte[] ROSA_CLARO = {(byte) 0xF6, (byte) 0xE3, (byte) 0xE8};
    private static final byte[] GRIS = {(byte) 0xE4, (byte) 0xE4, (byte) 0xEA};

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
            int col = Integer.parseInt(c[0]);
            celda(fila2, col, c[1], e.encabezado);
            celda(fila3, col, "", e.encabezado);
            hoja.addMergedRegion(new CellRangeAddress(1, 2, col, col));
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
            celda(fila2, 23 + i, control[i], e.encabezadoControl);
            celda(fila3, 23 + i, "", e.encabezadoControl);
            hoja.addMergedRegion(new CellRangeAddress(1, 2, 23 + i, 23 + i));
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
            celda(fila, 22, reg.getComentarios() == null || reg.getComentarios().isBlank() ? "N/A" : reg.getComentarios(), e.texto);
            celda(fila, 23, reg.getMesReportado() == null ? "" : MESES[reg.getMesReportado() - 1], e.texto);
            celda(fila, 24, textoEstatus(reg), e.texto);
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

        int[] anchos = {6, 28, 28, 45, 45, 30, 50, 16, 26, 13, 13, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 25, 13, 13, 10};
        for (int i = 0; i < anchos.length; i++) {
            hoja.setColumnWidth(i, anchos[i] * 256);
        }
        hoja.createFreezePane(2, 3); // fijas: No. + Dependencia y los encabezados
        hoja.setAutoFilter(new CellRangeAddress(2, Math.max(2, r - 1), 0, 25));
        paraImprimir(hoja, "2:3");
    }

    /**
     * Excel no ajusta solo el alto de una fila con texto largo: lo estimamos con el texto más largo
     * (caracteres que caben por renglón según el ancho de su columna) a 15 puntos por renglón.
     */
    private static float altoFila(RegistroProespinna reg) {
        String[] textos = {reg.getEstrategia().getClave() + " " + reg.getEstrategia().getDescripcion(),
                reg.getAccionPuntual(), reg.getDescripcion(), reg.getNombreActividad(), cobertura(reg),
                asociadas(reg), reg.getComentarios() == null ? "" : reg.getComentarios()};
        int[] caracteresPorRenglon = {50, 50, 55, 33, 28, 31, 27};
        int renglones = 1;
        for (int i = 0; i < textos.length; i++) {
            int largo = textos[i] == null ? 0 : textos[i].length();
            renglones = Math.max(renglones, (int) Math.ceil(largo / (double) caracteresPorRenglon[i]));
        }
        return Math.min(409, renglones * 15f + 4); // 409 pt es el máximo que admite Excel
    }

    /** Horizontal, tamaño oficio, todo el ancho en una página y los encabezados repetidos en cada hoja impresa. */
    private static void paraImprimir(Sheet hoja, String filasRepetidas) {
        PrintSetup impresion = hoja.getPrintSetup();
        impresion.setLandscape(true);
        impresion.setPaperSize(PrintSetup.LEGAL_PAPERSIZE);
        impresion.setFitWidth((short) 1);
        impresion.setFitHeight((short) 0);
        hoja.setFitToPage(true);
        hoja.setHorizontallyCenter(true);
        if (filasRepetidas != null) {
            hoja.setRepeatingRows(CellRangeAddress.valueOf(filasRepetidas));
        }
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
        int[] anchos = {6, 60, 18, 18, 14};
        for (int i = 0; i < anchos.length; i++) {
            hoja.setColumnWidth(i, anchos[i] * 256);
        }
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

    private static String textoEstatus(RegistroProespinna r) {
        return switch (r.getEstatus()) {
            case BORRADOR -> "Borrador";
            case ENVIADO, EN_REVISION -> "Por revisar";
            case OBSERVADO -> "Observado";
            case APROBADO -> "Aprobado";
        };
    }

    // ---------- celdas ----------

    private static void grupo(Sheet hoja, Row fila2, Row fila3, CellStyle estilo, int desde, String titulo, String... sub) {
        for (int i = 0; i < sub.length; i++) {
            celda(fila2, desde + i, i == 0 ? titulo : "", estilo);
            celda(fila3, desde + i, sub[i], estilo);
        }
        hoja.addMergedRegion(new CellRangeAddress(1, 1, desde, desde + sub.length - 1));
    }

    private static void celda(Row fila, int col, String valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellValue(valor == null ? "" : valor);
        c.setCellStyle(estilo);
    }

    private static void numeroCelda(Row fila, int col, long valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellValue(valor);
        c.setCellStyle(estilo);
    }

    private static void fecha(Row fila, int col, java.time.LocalDate valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        if (valor != null) {
            c.setCellValue(valor); // fecha real de Excel, no texto
        }
        c.setCellStyle(estilo);
    }

    private static void formula(Row fila, int col, String formula, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellFormula(formula);
        c.setCellStyle(estilo);
    }

    /** 0 -> A, 21 -> V (las columnas que usamos no pasan de la Z). */
    private static String letra(int col) {
        return String.valueOf((char) ('A' + col));
    }

    /** Estilos creados una sola vez: Excel admite un número limitado por archivo. */
    private static final class Estilos {
        final CellStyle titulo, encabezado, encabezadoControl, texto, numero, fecha, total;

        Estilos(XSSFWorkbook wb) {
            XSSFFont negritaBlanca = wb.createFont();
            negritaBlanca.setBold(true);
            negritaBlanca.setColor(new XSSFColor(new byte[]{(byte) 0xFF, (byte) 0xFF, (byte) 0xFF}, null));
            XSSFFont negrita = wb.createFont();
            negrita.setBold(true);
            XSSFFont tituloFuente = wb.createFont();
            tituloFuente.setBold(true);
            tituloFuente.setFontHeightInPoints((short) 14);
            tituloFuente.setColor(new XSSFColor(GUINDA, null));

            titulo = wb.createCellStyle();
            titulo.setFont(tituloFuente);
            titulo.setAlignment(HorizontalAlignment.CENTER);
            titulo.setVerticalAlignment(VerticalAlignment.CENTER);

            encabezado = relleno(wb, GUINDA, negritaBlanca);
            encabezadoControl = relleno(wb, GRIS, negrita);

            texto = conBorde(wb);
            texto.setWrapText(true);
            texto.setVerticalAlignment(VerticalAlignment.TOP);

            numero = conBorde(wb);
            numero.setAlignment(HorizontalAlignment.CENTER);
            numero.setVerticalAlignment(VerticalAlignment.TOP);

            fecha = conBorde(wb);
            fecha.setDataFormat(wb.getCreationHelper().createDataFormat().getFormat("dd/mm/yyyy"));
            fecha.setAlignment(HorizontalAlignment.CENTER);
            fecha.setVerticalAlignment(VerticalAlignment.TOP);

            total = relleno(wb, ROSA_CLARO, negrita);
        }

        private static XSSFCellStyle relleno(XSSFWorkbook wb, byte[] rgb, Font fuente) {
            XSSFCellStyle s = conBorde(wb);
            s.setFillForegroundColor(new XSSFColor(rgb, null));
            s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            s.setFont(fuente);
            s.setWrapText(true);
            s.setAlignment(HorizontalAlignment.CENTER);
            s.setVerticalAlignment(VerticalAlignment.CENTER);
            return s;
        }

        private static XSSFCellStyle conBorde(XSSFWorkbook wb) {
            XSSFCellStyle s = wb.createCellStyle();
            s.setBorderTop(BorderStyle.THIN);
            s.setBorderBottom(BorderStyle.THIN);
            s.setBorderLeft(BorderStyle.THIN);
            s.setBorderRight(BorderStyle.THIN);
            return s;
        }
    }
}
