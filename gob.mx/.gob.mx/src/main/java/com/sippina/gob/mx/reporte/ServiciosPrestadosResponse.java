package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.reporte.ReporteEspecialResponse.GrupoEdad;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Mes;
import com.sippina.gob.mx.secretaria.Secretaria;

import java.util.*;

/**
 * Datos del "Informe de Acciones del Programa Especial" (plantilla trimestral de 43 páginas):
 * por cada dependencia participante su total de servicios prestados, el desglose por mes y por
 * grupo de edad y sexo, y sus actividades; al final, el total general.
 *
 * Servicio prestado = una niña, niño o adolescente beneficiado (la columna "Total de NNA").
 * Así lo usan los propios documentos: en el ejemplo del ISSSTEP las edades suman 2,558,
 * igual que "2 mil 558 consultas otorgadas" y que "2,558 NNA beneficiados en julio".
 */
public record ServiciosPrestadosResponse(
        ReporteEspecialResponse.Filtros filtros,
        String periodo,
        long totalServicios,
        List<Dependencia> dependencias,
        String notaTecnica) {

    public record Dependencia(Long id, String nombre, String siglas, long registros, long serviciosPrestados,
                              List<Mes> porMes, List<GrupoEdad> porGrupoEdad, List<Actividad> actividades) {
    }

    public record Actividad(Long id, String nombre, String descripcion, int mes, String estrategia,
                            String lineaAccion, long nna) {
    }

    static final String NOTA_TECNICA = "Un servicio prestado equivale a una niña, niño o adolescente beneficiado "
            + "(columna \"Total de NNA beneficiados\" del formato). Una misma persona se cuenta cada vez que recibe "
            + "un servicio. Fuente: registros capturados por cada instancia responsable en SIPINNA.";

    private static final String[] MESES = {"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
            "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"};

    /**
     * Arma el informe en memoria. Se usa igual desde el endpoint y desde el Excel, para que los dos cuadren.
     * Toda dependencia participante aparece aunque no haya reportado (con 0), como en la tabla de la página 40.
     */
    static ServiciosPrestadosResponse armar(ReporteEspecialResponse.Filtros filtros, Integer anio, Integer trimestre,
                                            List<Secretaria> participantes, List<RegistroEspecial> registros) {
        int desde = trimestre == null ? 1 : (trimestre - 1) * 3 + 1;
        int hasta = trimestre == null ? 12 : desde + 2;

        Map<Long, Secretaria> secretarias = new LinkedHashMap<>();
        participantes.forEach(s -> secretarias.put(s.getId(), s));
        Map<Long, List<RegistroEspecial>> porSecretaria = new HashMap<>();
        for (RegistroEspecial r : registros) {
            secretarias.putIfAbsent(r.getSecretaria().getId(), r.getSecretaria());
            porSecretaria.computeIfAbsent(r.getSecretaria().getId(), k -> new ArrayList<>()).add(r);
        }

        List<Dependencia> dependencias = new ArrayList<>();
        long total = 0;
        for (Secretaria s : secretarias.values()) {
            List<RegistroEspecial> suyos = porSecretaria.getOrDefault(s.getId(), List.of());
            long[] meses = new long[13];
            long[] grupos = new long[4]; // niñas, adolescentes mujeres, niños, adolescentes hombres
            List<Actividad> actividades = new ArrayList<>();
            long servicios = 0;
            for (RegistroEspecial r : suyos) {
                long nna = 0;
                for (BeneficiarioEdad b : r.getBeneficiarios()) {
                    grupos[(b.getSexo() == Sexo.MUJER ? 0 : 2) + (b.getEdad() <= 11 ? 0 : 1)] += b.getCantidad();
                    nna += b.getCantidad();
                }
                meses[r.getMesReportado()] += nna;
                servicios += nna;
                actividades.add(new Actividad(r.getId(), r.getNombreActividad(), r.getDescripcion(), r.getMesReportado(),
                        r.getEstrategia().getClave(), r.getLineaAccion(), nna));
            }
            List<Mes> porMes = new ArrayList<>();
            for (int m = desde; m <= hasta; m++) {
                int mes = m; // la lambda solo acepta variables que no cambian
                long regs = suyos.stream().filter(x -> x.getMesReportado() == mes).count();
                porMes.add(new Mes(m, regs, meses[m]));
            }
            actividades.sort(Comparator.comparingInt(Actividad::mes).thenComparing(Actividad::nombre));
            dependencias.add(new Dependencia(s.getId(), s.getNombre(), s.getSiglas(), suyos.size(), servicios, porMes,
                    List.of(new GrupoEdad("NINAS", "Niñas (0-11)", grupos[0]),
                            new GrupoEdad("ADOLESCENTES_MUJERES", "Adolescentes mujeres (12-17)", grupos[1]),
                            new GrupoEdad("NINOS", "Niños (0-11)", grupos[2]),
                            new GrupoEdad("ADOLESCENTES_HOMBRES", "Adolescentes hombres (12-17)", grupos[3])),
                    actividades));
            total += servicios;
        }
        dependencias.sort(Comparator.comparing(Dependencia::nombre));
        return new ServiciosPrestadosResponse(filtros, periodo(anio, desde, hasta), total, dependencias, NOTA_TECNICA);
    }

    /** "Abril - Junio 2026", "Enero - Diciembre 2026" (reporte anual) o "Enero - Diciembre" sin año. */
    static String periodo(Integer anio, int desde, int hasta) {
        return MESES[desde - 1] + " - " + MESES[hasta - 1] + (anio == null ? "" : " " + anio);
    }
}
