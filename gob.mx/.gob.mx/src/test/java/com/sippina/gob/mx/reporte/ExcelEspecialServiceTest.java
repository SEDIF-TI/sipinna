package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.EstrategiaEspecial;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.periodo.PeriodoCaptura;
import com.sippina.gob.mx.secretaria.Secretaria;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * El Excel del Programa Especial debe respetar el acomodo del formato oficial (A a AZ).
 * No usa base de datos: el servicio de reportes se reemplaza por un "doble" (mock) con datos conocidos.
 */
class ExcelEspecialServiceTest {

    // Columnas del formato oficial (0 = A)
    private static final int Z = 25, AA = 26, AX = 49, AY = 50, AZ = 51;

    @Test
    void respetaEncabezadosYCeldasCombinadasDelFormato() throws IOException {
        try (Workbook wb = generar(List.of(registro()))) {
            Sheet hoja = wb.getSheet("Seguimiento");
            assertThat(texto(hoja, 0, 0)).startsWith("SEGUIMIENTO AL PROGRAMA ESPECIAL");
            assertThat(texto(hoja, 2, 14)).isEqualTo("0 AÑOS");      // O3
            assertThat(texto(hoja, 2, Z)).isEqualTo("11 AÑOS");      // Z3
            assertThat(texto(hoja, 2, AA)).isEqualTo("12 AÑOS");     // AA3
            assertThat(texto(hoja, 2, AX)).isEqualTo("17 AÑOS");     // AX3
            assertThat(hoja.getMergedRegions().stream().map(CellRangeAddress::formatAsString))
                    .contains("A1:AZ1", "O2:Z2", "AA2:AF2", "AG2:AR2", "AS2:AX2", "AY2:AY3", "AZ2:AZ3");
            assertThat(wb.getSheet("Servicios por dependencia")).isNotNull();
            assertThat(wb.getSheet("Filtros")).isNotNull();
        }
    }

    @Test
    void cadaEdadCaeEnSuColumnaYElTotalEsUnaFormula() throws IOException {
        try (Workbook wb = generar(List.of(registro()))) {
            Row fila = wb.getSheet("Seguimiento").getRow(3); // fila 4 de Excel
            assertThat(fila.getCell(1).getStringCellValue()).isEqualTo("Secretaría de Prueba");
            assertThat(fila.getCell(7).getStringCellValue()).isEqualTo("Municipal: Acajete");
            assertThat(fila.getCell(9).getStringCellValue()).isEqualTo("No disponible"); // potencial nulo
            assertThat(fila.getCell(13).getStringCellValue()).isEqualTo("Noviembre");
            assertThat(fila.getCell(Z).getNumericCellValue()).isEqualTo(2);   // niña de 11 años
            assertThat(fila.getCell(AA).getNumericCellValue()).isEqualTo(3);  // adolescente mujer de 12
            assertThat(fila.getCell(AX).getNumericCellValue()).isEqualTo(4);  // adolescente hombre de 17

            Cell total = fila.getCell(AY);
            assertThat(total.getCellType()).isEqualTo(CellType.FORMULA);
            assertThat(total.getCellFormula()).isEqualTo("SUM(O4:AX4)");
            assertThat(total.getNumericCellValue()).isEqualTo(9); // valor ya calculado y guardado
        }
    }

    @Test
    void unComentarioQueEmpiezaConIgualSeGuardaComoTexto() throws IOException {
        try (Workbook wb = generar(List.of(registro()))) {
            Cell comentario = wb.getSheet("Seguimiento").getRow(3).getCell(AZ);
            assertThat(comentario.getCellType()).isEqualTo(CellType.STRING); // nunca FORMULA
            assertThat(comentario.getStringCellValue()).isEqualTo("=1+1");
        }
    }

    @Test
    void agregaUnaFilaDeTotales() throws IOException {
        try (Workbook wb = generar(List.of(registro(), registro()))) {
            Row total = wb.getSheet("Seguimiento").getRow(5);
            assertThat(total.getCell(0).getStringCellValue()).isEqualTo("TOTAL");
            assertThat(total.getCell(AY).getNumericCellValue()).isEqualTo(18);
        }
    }

    @Test
    void sinRegistrosLoDiceEnLaHoja() throws IOException {
        try (Workbook wb = generar(List.of())) {
            assertThat(texto(wb.getSheet("Seguimiento"), 3, 0)).isEqualTo("No hay registros con estos filtros.");
        }
    }

    // ---------- ayudas ----------

    private static Workbook generar(List<RegistroEspecial> registros) throws IOException {
        ReporteEspecialService reporte = mock(ReporteEspecialService.class);
        when(reporte.registros(any(), anyBoolean(), any(), any(), any(), any(), any())).thenReturn(registros);
        byte[] archivo = new ExcelEspecialService(reporte).generar("prueba", true, "enviados", 2026, 4, null, null);
        return new XSSFWorkbook(new ByteArrayInputStream(archivo));
    }

    private static String texto(Sheet hoja, int fila, int columna) {
        return hoja.getRow(fila).getCell(columna).getStringCellValue();
    }

    private static RegistroEspecial registro() {
        PeriodoCaptura periodo = new PeriodoCaptura();
        periodo.setAnio(2026);
        periodo.setTrimestre(4);

        RegistroEspecial r = new RegistroEspecial();
        r.setId(1L);
        r.setSecretaria(new Secretaria("Secretaría de Prueba", "SP"));
        r.setPeriodo(periodo);
        r.setMesReportado(11);
        r.setEstrategia(new EstrategiaEspecial("1.1.1.1", "Implemento de acciones para el Bienestar Integral"));
        r.setLineaAccion("1.1.1.1.6 Ofrecer actividades socioculturales");
        r.setNombreActividad("Taller");
        r.setDescripcion("Descripción");
        r.setCobertura(Cobertura.MUNICIPAL);
        r.getMunicipios().add(new Municipio("001", "Acajete"));
        r.setPoblacionObjetivo("NNA");
        r.setPoblacionPotencial(null);
        r.setPoblacionAtendida(9L);
        r.setFechaInicio(LocalDate.of(2026, 11, 3));
        r.setFechaConclusion(LocalDate.of(2026, 11, 28));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.MUJER, 11, 2));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.MUJER, 12, 3));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.HOMBRE, 17, 4));
        r.setTotalNna(9);
        r.setComentarios("=1+1");
        r.setEstatus(EstatusRegistro.APROBADO);
        return r;
    }
}
