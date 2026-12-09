package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.EstatusRegistro;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.time.LocalDate;

/**
 * Piezas compartidas por los Excel de PROESPINNA y del Programa Especial:
 * colores institucionales, estilos, escritura de celdas e impresión.
 *
 * Seguridad: los textos se escriben con setCellValue(String), así Excel los guarda como texto
 * y nunca como fórmula, aunque el capturista escriba "=algo".
 */
final class ExcelComun {

    static final String[] MESES = {"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
            "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"};
    private static final byte[] GUINDA = {(byte) 0x8B, (byte) 0x1E, (byte) 0x3F};
    private static final byte[] ROSA_CLARO = {(byte) 0xF6, (byte) 0xE3, (byte) 0xE8};
    private static final byte[] GRIS = {(byte) 0xE4, (byte) 0xE4, (byte) 0xEA};

    private ExcelComun() {
    }

    /** Horizontal, tamaño oficio, todo el ancho en una página y los encabezados repetidos en cada hoja impresa. */
    static void paraImprimir(Sheet hoja, String filasRepetidas) {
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

    /** Encabezado de una sola celda que ocupa las filas 2 y 3 (combinadas en vertical). */
    static void simple(Sheet hoja, Row fila2, Row fila3, CellStyle estilo, int col, String titulo) {
        celda(fila2, col, titulo, estilo);
        celda(fila3, col, "", estilo);
        hoja.addMergedRegion(new CellRangeAddress(1, 2, col, col));
    }

    /** Título en la fila 2 combinado a lo ancho, con un subtítulo por columna en la fila 3. */
    static void grupo(Sheet hoja, Row fila2, Row fila3, CellStyle estilo, int desde, String titulo, String... sub) {
        for (int i = 0; i < sub.length; i++) {
            celda(fila2, desde + i, i == 0 ? titulo : "", estilo);
            celda(fila3, desde + i, sub[i], estilo);
        }
        if (sub.length > 1) {
            hoja.addMergedRegion(new CellRangeAddress(1, 1, desde, desde + sub.length - 1));
        }
    }

    static void celda(Row fila, int col, String valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellValue(valor == null ? "" : valor);
        c.setCellStyle(estilo);
    }

    static void numeroCelda(Row fila, int col, long valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellValue(valor);
        c.setCellStyle(estilo);
    }

    static void fecha(Row fila, int col, LocalDate valor, CellStyle estilo) {
        Cell c = fila.createCell(col);
        if (valor != null) {
            c.setCellValue(valor); // fecha real de Excel, no texto
        }
        c.setCellStyle(estilo);
    }

    static void formula(Row fila, int col, String formula, CellStyle estilo) {
        Cell c = fila.createCell(col);
        c.setCellFormula(formula);
        c.setCellStyle(estilo);
    }

    /** 0 -> A, 25 -> Z, 26 -> AA, 50 -> AY (el Programa Especial llega hasta la columna BC). */
    static String letra(int col) {
        return CellReference.convertNumToColString(col);
    }

    static String textoEstatus(EstatusRegistro estatus) {
        return switch (estatus) {
            case BORRADOR -> "Borrador";
            case ENVIADO, EN_REVISION -> "Por revisar";
            case OBSERVADO -> "Observado";
            case APROBADO -> "Aprobado";
        };
    }

    static void anchos(Sheet hoja, int... anchos) {
        for (int i = 0; i < anchos.length; i++) {
            hoja.setColumnWidth(i, anchos[i] * 256);
        }
    }

    /**
     * Excel no ajusta solo el alto de una fila con texto largo: lo estimamos con el texto más largo
     * (caracteres que caben por renglón según el ancho de su columna) a 15 puntos por renglón.
     */
    static float altoFila(String[] textos, int[] caracteresPorRenglon) {
        int renglones = 1;
        for (int i = 0; i < textos.length; i++) {
            int largo = textos[i] == null ? 0 : textos[i].length();
            renglones = Math.max(renglones, (int) Math.ceil(largo / (double) caracteresPorRenglon[i]));
        }
        return Math.min(409, renglones * 15f + 4); // 409 pt es el máximo que admite Excel
    }

    /** Estilos creados una sola vez por archivo: Excel admite un número limitado. */
    static final class Estilos {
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
            titulo.setWrapText(true);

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
