package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.proespinna.BeneficiariosProespinna;
import com.sippina.gob.mx.proespinna.RegistroProespinna;
import com.sippina.gob.mx.reporte.ReporteEspecialResponse.GrupoEdad;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Mes;
import com.sippina.gob.mx.secretaria.Secretaria;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Datos del "Informe de Acciones en Beneficio de Niñas, Niños y Adolescentes" (PROESPINNA y Programa Especial,
 * trimestral y anual). Por cada dependencia: la tabla de actividades (Estrategia, Acción, Nombre, Descripción,
 * Cobertura y NNA beneficiados) y su "Total de Servicios Prestados"; al final, la tabla por dependencia,
 * el total general y la nota técnica.
 *
 * Servicio prestado, según la nota técnica oficial: "la acción de atención proporcionada o facilitada a una
 * niña, niño o adolescente en una actividad, servicio, programa o proyecto". Es decir, 1 NNA beneficiado.
 */
public record ServiciosPrestadosResponse(
        String programa,
        FiltrosInforme filtros,
        String periodo,
        long totalServicios,
        List<Dependencia> dependencias,
        String notaTecnica) {

    public record FiltrosInforme(String alcance, Integer anio, Integer trimestre, Long secretariaId) {
    }

    public record Dependencia(Long id, String nombre, String siglas, long registros, long serviciosPrestados,
                              List<Mes> porMes, List<GrupoEdad> porGrupoEdad, List<Actividad> actividades) {
    }

    /** Una fila de la tabla de actividades del informe. */
    public record Actividad(Long id, int mes, String estrategia, String accion, String nombre, String descripcion,
                            String cobertura, long nna) {
    }

    private static final String[] MESES = {"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
            "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"};

    /**
     * Orden en que aparecen las dependencias en los informes oficiales (plantillas 2026).
     * Una dependencia que no esté aquí va al final, por nombre.
     */
    private static final Map<Programa, List<String>> ORDEN_OFICIAL = Map.of(
            Programa.ESPECIAL, List.of(
                    "Secretaría de Bienestar del Estado de Puebla",
                    "Secretaría de Deporte y Juventud del Estado de Puebla",
                    "Sistema para el Desarrollo Integral de la Familia del Estado de Puebla",
                    "Secretaría de Arte y Cultura del Estado de Puebla",
                    "Museos del Estado de Puebla",
                    "ISSSTEP del Estado de Puebla",
                    "Secretaría de Educación Pública del Estado de Puebla",
                    "Secretaría de Medio Ambiente, Desarrollo Sustentable y Ordenamiento Territorial",
                    "Secretaría de Gobernación del Estado de Puebla",
                    "Secretaría de Seguridad Pública del Estado de Puebla",
                    "Comisión de Derechos Humanos del Estado de Puebla",
                    "Secretaría de las Mujeres del Estado de Puebla"),
            Programa.PROESPINNA, List.of(
                    "Secretaría de Seguridad Pública del Estado de Puebla",
                    "Secretaría de Educación Pública del Estado de Puebla",
                    "Comisión de Derechos Humanos del Estado de Puebla",
                    "Secretaría de Medio Ambiente, Desarrollo Sustentable y Ordenamiento Territorial",
                    "Secretaría de Arte y Cultura del Estado de Puebla",
                    "Secretaría de Deporte y Juventud del Estado de Puebla",
                    "Secretaría de Salud del Estado de Puebla",
                    "Secretaría de Desarrollo Turístico del Estado de Puebla",
                    "Secretaría de Desarrollo Económico y Trabajo del Estado de Puebla",
                    "Secretaría de Infraestructura del Estado de Puebla",
                    "Consejo de la Judicatura del Poder Judicial del Estado de Puebla",
                    // "Integrantes de SIPINNA" (presentación, diapositiva 3): aparecen en la lista del formato
                    // PROESPINNA pero no en las plantillas del informe; van al final
                    "Secretaría de Gobernación del Estado de Puebla",
                    "Secretaría de Planeación, Finanzas y Administración del Estado de Puebla",
                    "Secretaría de Bienestar del Estado de Puebla",
                    "Fiscalía General del Estado de Puebla"));

    /** Un registro reducido a lo que el informe necesita, venga del programa que venga. */
    record Entrada(Secretaria secretaria, int mes, long[] grupos, Actividad actividad) {
        long nna() {
            return grupos[0] + grupos[1] + grupos[2] + grupos[3];
        }
    }

    static Entrada de(RegistroEspecial r) {
        long[] g = new long[4]; // niñas 0-11, adolescentes mujeres 12-17, niños 0-11, adolescentes hombres 12-17
        for (BeneficiarioEdad b : r.getBeneficiarios()) {
            g[(b.getSexo() == Sexo.MUJER ? 0 : 2) + (b.getEdad() <= 11 ? 0 : 1)] += b.getCantidad();
        }
        String estrategia = r.getEstrategia() == null ? null
                : r.getEstrategia().getClave() + " " + r.getEstrategia().getNombre();
        return new Entrada(r.getSecretaria(), r.getMesReportado(), g, new Actividad(r.getId(), r.getMesReportado(),
                estrategia, r.getLineaAccion(), r.getNombreActividad(), r.getDescripcion(),
                cobertura(r.getCobertura(), r.getMunicipios()), g[0] + g[1] + g[2] + g[3]));
    }

    static Entrada de(RegistroProespinna r) {
        BeneficiariosProespinna b = r.getBeneficiarios();
        long[] g = {
                b.getNinas0a5() + b.getNinas6a8() + b.getNinas9a11(),
                b.getAdolescentesMujeres12a14() + b.getAdolescentesMujeres15a17(),
                b.getNinos0a5() + b.getNinos6a8() + b.getNinos9a11(),
                b.getAdolescentesHombres12a14() + b.getAdolescentesHombres15a17()};
        String estrategia = r.getEstrategia() == null ? null
                : r.getEstrategia().getClave() + " " + r.getEstrategia().getDescripcion();
        int mes = r.getMesReportado() == null ? 0 : r.getMesReportado();
        return new Entrada(r.getSecretaria(), mes, g, new Actividad(r.getId(), mes, estrategia, r.getAccionPuntual(),
                r.getNombreActividad(), r.getDescripcion(), cobertura(r.getCobertura(), r.getMunicipios()),
                g[0] + g[1] + g[2] + g[3]));
    }

    /**
     * Arma el informe. Lo usan igual el endpoint y el Excel, para que siempre cuadren.
     * Toda dependencia participante aparece aunque no haya reportado (con 0), como en la tabla final del informe.
     */
    static ServiciosPrestadosResponse armar(Programa programa, FiltrosInforme filtros, Integer anio, Integer trimestre,
                                            List<Secretaria> participantes, List<Entrada> entradas) {
        int desde = trimestre == null ? 1 : (trimestre - 1) * 3 + 1;
        int hasta = trimestre == null ? 12 : desde + 2;

        Map<Long, Secretaria> secretarias = new LinkedHashMap<>();
        participantes.forEach(s -> secretarias.put(s.getId(), s));
        Map<Long, List<Entrada>> porSecretaria = new HashMap<>();
        for (Entrada e : entradas) {
            secretarias.putIfAbsent(e.secretaria().getId(), e.secretaria());
            porSecretaria.computeIfAbsent(e.secretaria().getId(), k -> new ArrayList<>()).add(e);
        }

        List<Dependencia> dependencias = new ArrayList<>();
        long total = 0;
        for (Secretaria s : secretarias.values()) {
            List<Entrada> suyas = porSecretaria.getOrDefault(s.getId(), List.of());
            long[] meses = new long[13];
            long[] registrosMes = new long[13];
            long[] grupos = new long[4];
            long servicios = 0;
            for (Entrada e : suyas) {
                for (int i = 0; i < 4; i++) grupos[i] += e.grupos()[i];
                if (e.mes() >= 1 && e.mes() <= 12) {
                    meses[e.mes()] += e.nna();
                    registrosMes[e.mes()]++;
                }
                servicios += e.nna();
            }
            List<Mes> porMes = new ArrayList<>();
            for (int m = desde; m <= hasta; m++) {
                porMes.add(new Mes(m, registrosMes[m], meses[m]));
            }
            List<Actividad> actividades = suyas.stream().map(Entrada::actividad)
                    .sorted(Comparator.comparingInt(Actividad::mes).thenComparing(Actividad::id)).toList();
            dependencias.add(new Dependencia(s.getId(), s.getNombre(), s.getSiglas(), suyas.size(), servicios, porMes,
                    List.of(new GrupoEdad("NINAS", "Niñas (0-11)", grupos[0]),
                            new GrupoEdad("ADOLESCENTES_MUJERES", "Adolescentes mujeres (12-17)", grupos[1]),
                            new GrupoEdad("NINOS", "Niños (0-11)", grupos[2]),
                            new GrupoEdad("ADOLESCENTES_HOMBRES", "Adolescentes hombres (12-17)", grupos[3])),
                    actividades));
            total += servicios;
        }
        dependencias.sort(ordenOficial(programa));
        return new ServiciosPrestadosResponse(programa.name(), filtros, periodo(anio, desde, hasta), total, dependencias,
                notaTecnica(anio, desde, hasta, trimestre == null));
    }

    static Comparator<Dependencia> ordenOficial(Programa programa) {
        List<String> orden = ORDEN_OFICIAL.get(programa);
        return Comparator.comparingInt((Dependencia d) -> {
            int i = orden.indexOf(d.nombre());
            return i < 0 ? Integer.MAX_VALUE : i;
        }).thenComparing(Dependencia::nombre);
    }

    /** "Abril - Junio 2026", "Enero - Diciembre 2026" (anual) o sin año si no se filtró. */
    static String periodo(Integer anio, int desde, int hasta) {
        return MESES[desde - 1] + " - " + MESES[hasta - 1] + (anio == null ? "" : " " + anio);
    }

    /** Texto oficial de la nota técnica de los informes 2026, con el periodo correspondiente. */
    static String notaTecnica(Integer anio, int desde, int hasta, boolean anual) {
        String periodo = "de " + MESES[desde - 1].toLowerCase(Locale.ROOT) + " a " + MESES[hasta - 1].toLowerCase(Locale.ROOT)
                + (anio == null ? "" : " " + anio);
        String tipo = anual ? "anual" : "trimestral";
        return "El presente informe fue elaborado con información proporcionada mensualmente, " + periodo
                + ", por las Dependencias, Secretarías e Instituciones que forman parte del Sistema de Protección Integral"
                + " de los Derechos de las Niñas, Niños y Adolescentes del Estado de Puebla o que cuentan con Programas"
                + " Presupuestarios para la Atención Integral de Niñas, Niños y Adolescentes. La información numérica"
                + " presentada es responsabilidad de cada una de las instancias responsables, por lo que su veracidad,"
                + " exactitud, transparencia, así como la evidencia documental de cada uno de los servicios, actividades y"
                + " programas reportados, son aspectos de competencia de cada una de las Entidades de la Administración"
                + " Pública Estatal mencionadas en este Informe " + (anual ? "Anual" : "Trimestral") + ".\n\n"
                + "Asimismo, para fines prácticos se engloba el resultado de la gestión " + tipo + " de cada una de las"
                + " Dependencias, Secretarías e Instituciones, bajo el concepto Total de Servicios Prestados, considerando"
                + " la definición de servicio prestado como la acción de atención proporcionada o facilitada a una niña,"
                + " niño o adolescente en una actividad, servicio, programa o proyecto.";
    }

    private static String cobertura(Cobertura cobertura, Collection<Municipio> municipios) {
        if (cobertura == Cobertura.ESTATAL) {
            return "Estatal";
        }
        String lista = municipios == null ? "" : municipios.stream().map(Municipio::getNombre).sorted()
                .collect(Collectors.joining(", "));
        return lista.isEmpty() ? "Municipal" : lista;
    }
}
