package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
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
 * Exporta los registros del Programa Especial NNA con el MISMO acomodo del Excel oficial
 * "Seguimiento a Programa Especial NNA" (columnas A a AZ), más 3 columnas de control (BA a BC).
 *
 * Columnas del formato:
 *   A No. | B Instancia responsable | C Instancia asociada | D Programa o actividad | E Descripción
 *   F Estrategia | G Línea de acción | H Cobertura | I-K Población objetivo, potencial y atendida
 *   L-M Periodo | N Mes reportado
 *   O-Z Niñas 0-11 | AA-AF Adolescentes mujeres 12-17 | AG-AR Niños 0-11 | AS-AX Adolescentes hombres 12-17
 *   AY Total de NNA (=SUM(O:AX)) | AZ Comentarios
 *
 * Hojas: Seguimiento, Totales por instancia y Filtros.
 */
@Service
public class ExcelEspecialService {

    // Índices de columna (0 = A)
    private static final int COL_NINAS = 14;          // O
    private static final int COL_ADOL_MUJERES = 26;   // AA
    private static final int COL_NINOS = 32;          // AG
    private static final int COL_ADOL_HOMBRES = 44;   // AS
    private static final int COL_TOTAL = 50;          // AY
    private static final int COL_COMENTARIOS = 51;    // AZ
    private static final int COL_CONTROL = 52;        // BA
    private static final int ULTIMA_COL = 54;         // BC

    private final ReporteEspecialService reporteService;

    public ExcelEspecialService(ReporteEspecialService reporteService) {
        this.reporteService = reporteService;
    }

    /** Transacción abierta mientras se arma el archivo: municipios, asociadas y edades son LAZY. */
    @Transactional(readOnly = true)
    public byte[] generar(String username, boolean global, String alcance,
                          Integer anio, Integer trimestre, Long secretariaId, Long estrategiaId) {
        List<RegistroEspecial> registros =
                reporteService.registros(username, global, alcance, anio, trimestre, secretariaId, estrategiaId);

        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            Estilos e = new Estilos(wb);
            hojaSeguimiento(wb, e, registros);
            ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(null, anio, trimestre,
                    reporteService.participantes(username, global, secretariaId), registros);
            hojaServicios(wb, e, informe, registros);
            hojaFiltros(wb, e, username, alcance, anio, trimestre, secretariaId, estrategiaId, registros.size());
            wb.getCreationHelper().createFormulaEvaluator().evaluateAll();
            wb.write(salida);
            return salida.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException("No se pudo generar el Excel", ex);
        }
    }

    // ---------- Hoja 1: el formato oficial ----------

    private void hojaSeguimiento(XSSFWorkbook wb, Estilos e, List<RegistroEspecial> registros) {
        Sheet hoja = wb.createSheet("Seguimiento");

        Row titulo = hoja.createRow(0);
        titulo.setHeightInPoints(36);
        celda(titulo, 0, "SEGUIMIENTO AL PROGRAMA ESPECIAL DE PROTECCIÓN DE NIÑAS, NIÑOS Y ADOLESCENTES DEL ESTADO DE PUEBLA",
                e.titulo);
        hoja.addMergedRegion(new CellRangeAddress(0, 0, 0, COL_COMENTARIOS));

        Row fila2 = hoja.createRow(1);
        Row fila3 = hoja.createRow(2);
        fila2.setHeightInPoints(60);
        fila3.setHeightInPoints(32);

        String[] simples = {"No.", "INSTANCIA RESPONSABLE", "INSTANCIA ASOCIADA (si fuera el caso)",
                "NOMBRE DEL PROGRAMA O ACTIVIDAD", "DESCRIPCIÓN DE LA ACTIVIDAD", "ESTRATEGIA", "LÍNEA DE ACCIÓN",
                "COBERTURA ESTATAL o MUNICIPAL (si es municipal, listado de municipios atendidos)",
                "POBLACIÓN OBJETIVO", "POBLACIÓN POTENCIAL", "POBLACIÓN ATENDIDA"};
        for (int col = 0; col < simples.length; col++) {
            simple(hoja, fila2, fila3, e.encabezado, col, simples[col]);
        }
        grupo(hoja, fila2, fila3, e.encabezado, 11, "PERIODO DEL PROGRAMA", "FECHA DE INICIO", "FECHA DE CONCLUSIÓN");
        simple(hoja, fila2, fila3, e.encabezado, 13, "MES REPORTADO");
        grupo(hoja, fila2, fila3, e.encabezado, COL_NINAS, "NIÑAS BENEFICIADAS", edades(0, 11));
        grupo(hoja, fila2, fila3, e.encabezado, COL_ADOL_MUJERES, "ADOLESCENTES MUJERES BENEFICIADAS", edades(12, 17));
        grupo(hoja, fila2, fila3, e.encabezado, COL_NINOS, "NIÑOS BENEFICIADOS", edades(0, 11));
        grupo(hoja, fila2, fila3, e.encabezado, COL_ADOL_HOMBRES, "ADOLESCENTES HOMBRES BENEFICIADOS", edades(12, 17));
        simple(hoja, fila2, fila3, e.encabezado, COL_TOTAL, "TOTAL DE NNA BENEFICIADOS");
        simple(hoja, fila2, fila3, e.encabezado, COL_COMENTARIOS, "COMENTARIOS");
        // Columnas de control del sistema (no están en el formato oficial)
        String[] control = {"Periodo", "Estatus", "Folio SIPINNA"};
        for (int i = 0; i < control.length; i++) {
            simple(hoja, fila2, fila3, e.encabezadoControl, COL_CONTROL + i, control[i]);
        }

        int r = 3;
        int numero = 1;
        for (RegistroEspecial reg : registros) {
            Row fila = hoja.createRow(r);
            int excel = r + 1;
            numeroCelda(fila, 0, numero++, e.numero);
            celda(fila, 1, reg.getSecretaria().getNombre(), e.texto);
            celda(fila, 2, asociadas(reg), e.texto);
            celda(fila, 3, reg.getNombreActividad(), e.texto);
            celda(fila, 4, reg.getDescripcion(), e.texto);
            celda(fila, 5, estrategia(reg), e.texto);
            celda(fila, 6, reg.getLineaAccion(), e.texto);
            celda(fila, 7, cobertura(reg), e.texto);
            celda(fila, 8, reg.getPoblacionObjetivo(), e.texto);
            if (reg.getPoblacionPotencial() == null) {
                celda(fila, 9, "No disponible", e.numero);
            } else {
                numeroCelda(fila, 9, reg.getPoblacionPotencial(), e.numero);
            }
            numeroCelda(fila, 10, reg.getPoblacionAtendida(), e.numero);
            fecha(fila, 11, reg.getFechaInicio(), e.fecha);
            fecha(fila, 12, reg.getFechaConclusion(), e.fecha);
            celda(fila, 13, MESES[reg.getMesReportado() - 1], e.texto);

            long[][] edades = edadesPorSexo(reg);
            for (int edad = 0; edad <= 11; edad++) {
                numeroCelda(fila, COL_NINAS + edad, edades[0][edad], e.numero);
                numeroCelda(fila, COL_NINOS + edad, edades[1][edad], e.numero);
            }
            for (int edad = 12; edad <= 17; edad++) {
                numeroCelda(fila, COL_ADOL_MUJERES + edad - 12, edades[0][edad], e.numero);
                numeroCelda(fila, COL_ADOL_HOMBRES + edad - 12, edades[1][edad], e.numero);
            }
            formula(fila, COL_TOTAL, "SUM(" + letra(COL_NINAS) + excel + ":" + letra(COL_TOTAL - 1) + excel + ")", e.total);
            celda(fila, COL_COMENTARIOS, vacioComoNa(reg.getComentarios()), e.texto);
            celda(fila, COL_CONTROL, "T" + reg.getPeriodo().getTrimestre() + " " + reg.getPeriodo().getAnio(), e.texto);
            celda(fila, COL_CONTROL + 1, textoEstatus(reg.getEstatus()), e.texto);
            numeroCelda(fila, COL_CONTROL + 2, reg.getId(), e.numero);
            fila.setHeightInPoints(altoFila(reg));
            r++;
        }

        if (!registros.isEmpty()) {
            Row total = hoja.createRow(r);
            celda(total, 0, "TOTAL", e.total);
            for (int col = 1; col <= 8; col++) {
                celda(total, col, "", e.total);
            }
            hoja.addMergedRegion(new CellRangeAddress(r, r, 0, 8));
            // Población potencial: SUM ignora los "No disponible" (son texto)
            for (int col = 9; col <= COL_TOTAL; col++) {
                if (col >= 11 && col <= 13) {
                    celda(total, col, "", e.total);
                    continue;
                }
                String l = letra(col);
                formula(total, col, "SUM(" + l + "4:" + l + r + ")", e.total);
            }
        } else {
            celda(hoja.createRow(r), 0, "No hay registros con estos filtros.", e.texto);
        }

        int[] anchos = new int[ULTIMA_COL + 1];
        int[] textos = {6, 28, 26, 30, 50, 32, 50, 26, 26, 13, 13, 13, 13, 12};
        System.arraycopy(textos, 0, anchos, 0, textos.length);
        Arrays.fill(anchos, COL_NINAS, COL_TOTAL, 6);
        anchos[COL_TOTAL] = 12;
        anchos[COL_COMENTARIOS] = 26;
        anchos[COL_CONTROL] = 11;
        anchos[COL_CONTROL + 1] = 13;
        anchos[COL_CONTROL + 2] = 10;
        anchos(hoja, anchos);

        hoja.createFreezePane(2, 3);
        hoja.setAutoFilter(new CellRangeAddress(2, Math.max(2, r - 1), 0, ULTIMA_COL));
        paraImprimir(hoja, "2:3");
    }

    /** [0] mujeres, [1] hombres; índice = edad. Las edades sin fila quedan en 0. */
    private static long[][] edadesPorSexo(RegistroEspecial reg) {
        long[][] edades = new long[2][18];
        for (BeneficiarioEdad b : reg.getBeneficiarios()) {
            if (b.getEdad() >= 0 && b.getEdad() < 18) {
                edades[b.getSexo() == Sexo.MUJER ? 0 : 1][b.getEdad()] += b.getCantidad();
            }
        }
        return edades;
    }

    private static String[] edades(int desde, int hasta) {
        String[] titulos = new String[hasta - desde + 1];
        for (int edad = desde; edad <= hasta; edad++) {
            titulos[edad - desde] = edad + (edad == 1 ? " AÑO" : " AÑOS");
        }
        return titulos;
    }

    private static float altoFila(RegistroEspecial reg) {
        String[] textos = {asociadas(reg), reg.getNombreActividad(), reg.getDescripcion(), estrategia(reg),
                reg.getLineaAccion(), cobertura(reg), reg.getPoblacionObjetivo(), vacioComoNa(reg.getComentarios())};
        return ExcelComun.altoFila(textos, new int[]{29, 33, 55, 35, 55, 28, 28, 28});
    }

    // ---------- Hoja 2: servicios prestados por dependencia (tabla de la página 40 del informe) ----------

    private void hojaServicios(XSSFWorkbook wb, Estilos e, ServiciosPrestadosResponse informe,
                               List<RegistroEspecial> registros) {
        Sheet hoja = wb.createSheet("Servicios por dependencia");
        Row titulo = hoja.createRow(0);
        titulo.setHeightInPoints(30);
        celda(titulo, 0, "TOTAL DE SERVICIOS PRESTADOS POR DEPENDENCIA · " + informe.periodo().toUpperCase(), e.titulo);
        hoja.addMergedRegion(new CellRangeAddress(0, 0, 0, 8));

        Row enc = hoja.createRow(1);
        String[] titulos = {"No.", "Dependencia", "Registros", "Población atendida",
                "Niñas (0-11)", "Adolescentes mujeres (12-17)", "Niños (0-11)", "Adolescentes hombres (12-17)",
                "Total de servicios prestados"};
        for (int i = 0; i < titulos.length; i++) {
            celda(enc, i, titulos[i], e.encabezado);
        }
        enc.setHeightInPoints(45);

        Map<Long, Long> atendida = new HashMap<>();
        registros.forEach(r -> atendida.merge(r.getSecretaria().getId(), (long) r.getPoblacionAtendida(), Long::sum));

        int r = 2;
        for (ServiciosPrestadosResponse.Dependencia d : informe.dependencias()) {
            Row fila = hoja.createRow(r);
            numeroCelda(fila, 0, r - 1, e.numero);
            celda(fila, 1, d.nombre(), e.texto);
            numeroCelda(fila, 2, d.registros(), e.numero);
            numeroCelda(fila, 3, atendida.getOrDefault(d.id(), 0L), e.numero);
            for (int i = 0; i < 4; i++) {
                numeroCelda(fila, 4 + i, d.porGrupoEdad().get(i).nna(), e.numero);
            }
            formula(fila, 8, "SUM(E" + (r + 1) + ":H" + (r + 1) + ")", e.total);
            r++;
        }
        Row total = hoja.createRow(r);
        celda(total, 0, "", e.total);
        celda(total, 1, "TOTAL", e.total);
        for (int col = 2; col <= 8; col++) {
            String l = letra(col);
            formula(total, col, r > 2 ? "SUM(" + l + "3:" + l + r + ")" : "0", e.total);
        }
        Row nota = hoja.createRow(r + 2);
        celda(nota, 0, "Nota técnica: " + informe.notaTecnica(), e.texto);
        hoja.addMergedRegion(new CellRangeAddress(r + 2, r + 2, 0, 8));
        nota.setHeightInPoints(48);

        anchos(hoja, 6, 55, 11, 13, 11, 15, 11, 15, 15);
        hoja.createFreezePane(0, 2);
        paraImprimir(hoja, "1:2");
    }

    // ---------- Hoja 3: de qué es este archivo ----------

    private void hojaFiltros(XSSFWorkbook wb, Estilos e, String username, String alcance, Integer anio,
                             Integer trimestre, Long secretariaId, Long estrategiaId, int total) {
        Sheet hoja = wb.createSheet("Filtros");
        String[][] datos = {
                {"Programa", "Programa Especial de Protección de Niñas, Niños y Adolescentes"},
                {"Generado", LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))},
                {"Generado por", username},
                {"Registros incluidos", "aprobados".equals(ReporteComun.normalizarAlcance(alcance))
                        ? "Solo aprobados" : "Todos los enviados (incluye por revisar y observados)"},
                {"Año", anio == null ? "Todos" : String.valueOf(anio)},
                {"Trimestre", trimestre == null ? "Todos" : String.valueOf(trimestre)},
                {"Secretaría (id)", secretariaId == null ? "Todas" : String.valueOf(secretariaId)},
                {"Estrategia (id)", estrategiaId == null ? "Todas" : String.valueOf(estrategiaId)},
                {"Total de registros", String.valueOf(total)},
                {"Nota", "El Total de NNA cuenta atenciones: una misma niña, niño o adolescente puede contarse "
                        + "más de una vez si participó en varias actividades. La población atendida la reporta "
                        + "cada instancia y puede incluir personas adultas."}};
        for (int i = 0; i < datos.length; i++) {
            Row fila = hoja.createRow(i);
            celda(fila, 0, datos[i][0], e.encabezadoControl);
            celda(fila, 1, datos[i][1], e.texto);
        }
        hoja.setColumnWidth(0, 22 * 256);
        hoja.setColumnWidth(1, 90 * 256);
    }

    // ---------- textos ----------

    private static String estrategia(RegistroEspecial r) {
        return "Estrategia: " + r.getEstrategia().getClave() + " " + r.getEstrategia().getNombre();
    }

    private static String asociadas(RegistroEspecial r) {
        String texto = r.getDependenciaAsociada();
        return texto == null || texto.isBlank() ? "No aplica" : texto;
    }

    private static String cobertura(RegistroEspecial r) {
        if (r.getCobertura() == Cobertura.ESTATAL) {
            return "Estatal";
        }
        String municipios = r.getMunicipios().stream().map(Municipio::getNombre).sorted().collect(Collectors.joining(", "));
        return municipios.isEmpty() ? "Municipal" : "Municipal: " + municipios;
    }

    private static String vacioComoNa(String texto) {
        return texto == null || texto.isBlank() ? "No aplica" : texto; // como pide la guía del formato
    }
}
