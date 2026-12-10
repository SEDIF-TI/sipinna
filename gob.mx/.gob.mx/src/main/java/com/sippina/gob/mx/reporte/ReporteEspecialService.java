package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.reporte.ReporteEspecialResponse.*;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.AvanceSecretaria;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Grupo;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.Mes;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

import static com.sippina.gob.mx.reporte.ReporteComun.n;

/**
 * Reportes del Programa Especial NNA. Mismo diseño que ReporteService (PROESPINNA):
 * PostgreSQL suma con GROUP BY y a Java solo llegan filas ya agregadas.
 *
 * Diferencias con PROESPINNA:
 * - El filtro de catálogo es por ESTRATEGIA (1.1.1.1, 1.1.1.2, 1.1.1.3), no por objetivo.
 * - Las edades vienen exactas (0 a 17) en la tabla registro_especial_beneficiario,
 *   así que la gráfica de población puede ir año por año.
 */
@Service
public class ReporteEspecialService {

    private static final int EDADES = 18;

    @PersistenceContext
    private EntityManager em;

    private final ReporteComun comun;
    private final SecretariaRepository secretariaRepository;

    public ReporteEspecialService(ReporteComun comun, SecretariaRepository secretariaRepository) {
        this.comun = comun;
        this.secretariaRepository = secretariaRepository;
    }

    @Transactional(readOnly = true)
    public ReporteEspecialResponse especial(String username, boolean global, String alcance,
                                            Integer anio, Integer trimestre, Long secretariaId, Long estrategiaId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, estrategiaId);
        List<Edad> porEdad = porEdad(f);

        return new ReporteEspecialResponse(
                new Filtros(f.alcance(), anio, trimestre, f.secretariaId(), estrategiaId),
                resumen(f),
                porEdad,
                porGrupoEdad(porEdad),
                porEstrategia(f),
                coberturaLineas(f),
                lineasMasAtendidas(f),
                porMes(f, trimestre),
                avance(f.sinEstatus()),
                municipios(f),
                colaboracion(f),
                porCobertura(f));
    }

    /** Los registros completos con los MISMOS filtros que las gráficas (para el Excel). */
    @Transactional(readOnly = true)
    public List<RegistroEspecial> registros(String username, boolean global, String alcance,
                                            Integer anio, Integer trimestre, Long secretariaId, Long estrategiaId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, estrategiaId);
        return f.lista(em, "select r from RegistroEspecial r",
                " order by r.secretaria.nombre, r.estrategia.clave, r.lineaAccionCatalogo.clave, r.fechaInicio, r.id",
                RegistroEspecial.class);
    }

    /**
     * Informe trimestral (o anual, sin trimestre): servicios prestados por dependencia.
     * Usa los mismos filtros que las gráficas; sin estrategia, porque el informe es por dependencia.
     */
    @Transactional(readOnly = true)
    public ServiciosPrestadosResponse servicios(String username, boolean global, String alcance,
                                                Integer anio, Integer trimestre, Long secretariaId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, null);
        List<RegistroEspecial> registros = registros(username, global, alcance, anio, trimestre, secretariaId, null);
        return ServiciosPrestadosResponse.armar(Programa.ESPECIAL,
                new ServiciosPrestadosResponse.FiltrosInforme(f.alcance(), anio, trimestre, f.secretariaId()), anio, trimestre,
                participantes(f.secretariaId()), registros.stream().map(ServiciosPrestadosResponse::de).toList());
    }

    /** Las dependencias que deben aparecer en el informe: las 12 participantes, o solo la filtrada. */
    @Transactional(readOnly = true)
    public List<Secretaria> participantes(String username, boolean global, Long secretariaId) {
        return participantes(comun.secretariaPermitida(username, global, secretariaId));
    }

    private List<Secretaria> participantes(Long secretariaId) {
        return secretariaId != null
                ? secretariaRepository.findById(secretariaId).map(List::of).orElse(List.of())
                : secretariaRepository.participantes(Programa.ESPECIAL);
    }

    private Filtro filtro(String username, boolean global, String alcance,
                          Integer anio, Integer trimestre, Long secretariaId, Long estrategiaId) {
        String alcanceNormalizado = ReporteComun.normalizarAlcance(alcance);
        List<EstatusRegistro> estatus = ReporteComun.estatus(alcanceNormalizado);
        ReporteComun.validarTrimestre(trimestre);
        return new Filtro(alcanceNormalizado, estatus, anio, trimestre,
                comun.secretariaPermitida(username, global, secretariaId), estrategiaId);
    }

    // ---------- cada gráfica ----------

    private Resumen resumen(Filtro f) {
        Object[] fila = f.lista(em, "select count(r), sum(r.totalNna), sum(r.poblacionAtendida), sum(r.poblacionPotencial),"
                + " count(distinct r.secretaria.id) from RegistroEspecial r", "", Object[].class).get(0);
        long sinPotencial = contar("select count(r) from RegistroEspecial r", f, " and r.poblacionPotencial is null");

        String lineas = "select count(l) from LineaAccionEspecial l where l.activo = true"
                + (f.estrategiaId() != null ? " and l.estrategia.id = :e" : "");
        TypedQuery<Long> q = em.createQuery(lineas, Long.class);
        if (f.estrategiaId() != null) q.setParameter("e", f.estrategiaId());

        return new Resumen(
                n(fila[0]), n(fila[1]), n(fila[2]), n(fila[3]), sinPotencial,
                n(fila[4]),
                f.secretariaId() != null ? 1 : secretariaRepository.participantes(Programa.ESPECIAL).size(),
                contar("select count(distinct r.lineaAccionCatalogo.id) from RegistroEspecial r", f, ""),
                q.getSingleResult(),
                contar("select count(distinct m.id) from RegistroEspecial r join r.municipios m", f, ""),
                em.createQuery("select count(m) from Municipio m", Long.class).getSingleResult());
    }

    /** Las 18 edades, con ceros donde no hubo nadie (una barra en 0 también informa). */
    private List<Edad> porEdad(Filtro f) {
        long[] mujeres = new long[EDADES];
        long[] hombres = new long[EDADES];
        f.lista(em, "select b.edad, b.sexo, sum(b.cantidad) from RegistroEspecial r join r.beneficiarios b",
                        " group by b.edad, b.sexo", Object[].class)
                .forEach(x -> {
                    int edad = (Integer) x[0];
                    if (edad >= 0 && edad < EDADES) {
                        (x[1] == Sexo.MUJER ? mujeres : hombres)[edad] = n(x[2]);
                    }
                });
        List<Edad> edades = new ArrayList<>(EDADES);
        for (int e = 0; e < EDADES; e++) {
            edades.add(new Edad(e, mujeres[e], hombres[e]));
        }
        return edades;
    }

    /** Se arma con las edades ya sumadas: no hace falta otra consulta. Cortes del formato: 0-11 y 12-17. */
    private static List<GrupoEdad> porGrupoEdad(List<Edad> edades) {
        long ninas = 0, adolescentesMujeres = 0, ninos = 0, adolescentesHombres = 0;
        for (Edad e : edades) {
            if (e.edad() <= 11) {
                ninas += e.mujeres();
                ninos += e.hombres();
            } else {
                adolescentesMujeres += e.mujeres();
                adolescentesHombres += e.hombres();
            }
        }
        return List.of(
                new GrupoEdad("NINAS", "Niñas (0-11)", ninas),
                new GrupoEdad("ADOLESCENTES_MUJERES", "Adolescentes mujeres (12-17)", adolescentesMujeres),
                new GrupoEdad("NINOS", "Niños (0-11)", ninos),
                new GrupoEdad("ADOLESCENTES_HOMBRES", "Adolescentes hombres (12-17)", adolescentesHombres));
    }

    /** Siempre las estrategias activas (o la filtrada), aunque estén en 0. */
    private List<Grupo> porEstrategia(Filtro f) {
        Map<Long, Object[]> sumas = f.lista(em, "select r.estrategia.id, count(r), sum(r.totalNna) from RegistroEspecial r",
                        " group by r.estrategia.id", Object[].class)
                .stream().collect(Collectors.toMap(x -> (Long) x[0], x -> x));
        String jpql = "select e.id, e.clave, e.nombre from EstrategiaEspecial e where e.activo = true"
                + (f.estrategiaId() != null ? " and e.id = :e" : "") + " order by e.clave";
        TypedQuery<Object[]> q = em.createQuery(jpql, Object[].class);
        if (f.estrategiaId() != null) q.setParameter("e", f.estrategiaId());
        return q.getResultList().stream().map(e -> {
            Object[] s = sumas.get((Long) e[0]);
            return new Grupo((Long) e[0], (String) e[1], (String) e[2], s == null ? 0 : n(s[1]), s == null ? 0L : n(s[2]));
        }).toList();
    }

    private List<CoberturaEstrategia> coberturaLineas(Filtro f) {
        Map<String, Long> atendidas = f.lista(em, "select r.estrategia.clave, count(distinct r.lineaAccionCatalogo.id)"
                        + " from RegistroEspecial r", " group by r.estrategia.clave", Object[].class)
                .stream().collect(Collectors.toMap(x -> (String) x[0], x -> n(x[1])));
        String jpql = "select e.clave, e.nombre, count(l) from LineaAccionEspecial l join l.estrategia e"
                + " where l.activo = true" + (f.estrategiaId() != null ? " and e.id = :e" : "")
                + " group by e.clave, e.nombre order by e.clave";
        TypedQuery<Object[]> q = em.createQuery(jpql, Object[].class);
        if (f.estrategiaId() != null) q.setParameter("e", f.estrategiaId());
        return q.getResultList().stream()
                .map(x -> new CoberturaEstrategia((String) x[0], (String) x[1], atendidas.getOrDefault((String) x[0], 0L), n(x[2])))
                .toList();
    }

    /** Top 10 líneas de acción con más registros. */
    private List<Grupo> lineasMasAtendidas(Filtro f) {
        return f.lista(em, "select l.id, l.clave, l.descripcion, count(r), sum(r.totalNna)"
                                + " from RegistroEspecial r join r.lineaAccionCatalogo l",
                        " group by l.id, l.clave, l.descripcion order by count(r) desc, l.clave", Object[].class, 10)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), n(x[4]))).toList();
    }

    private List<Mes> porMes(Filtro f, Integer trimestre) {
        Map<Integer, Object[]> sumas = f.lista(em, "select r.mesReportado, count(r), sum(r.totalNna) from RegistroEspecial r",
                        " group by r.mesReportado", Object[].class)
                .stream().collect(Collectors.toMap(x -> (Integer) x[0], x -> x));
        int desde = trimestre == null ? 1 : (trimestre - 1) * 3 + 1;
        int hasta = trimestre == null ? 12 : desde + 2;
        List<Mes> meses = new ArrayList<>();
        for (int m = desde; m <= hasta; m++) {
            Object[] s = sumas.get(m);
            meses.add(new Mes(m, s == null ? 0 : n(s[1]), s == null ? 0 : n(s[2])));
        }
        return meses;
    }

    /** Todas las secretarías activas, también las que no han capturado nada. */
    private List<AvanceSecretaria> avance(Filtro sinEstatus) {
        Map<Long, Map<EstatusRegistro, Long>> conteos = new HashMap<>();
        sinEstatus.lista(em, "select r.secretaria.id, r.estatus, count(r) from RegistroEspecial r",
                        " group by r.secretaria.id, r.estatus", Object[].class)
                .forEach(x -> conteos.computeIfAbsent((Long) x[0], k -> new EnumMap<>(EstatusRegistro.class))
                        .put((EstatusRegistro) x[1], n(x[2])));

        List<Secretaria> secretarias = sinEstatus.secretariaId() != null
                ? secretariaRepository.findById(sinEstatus.secretariaId()).map(List::of).orElse(List.of())
                : secretariaRepository.participantes(Programa.ESPECIAL);

        return secretarias.stream().map(s -> {
            Map<EstatusRegistro, Long> c = conteos.getOrDefault(s.getId(), Map.of());
            return new AvanceSecretaria(s.getId(), s.getNombre(), s.getSiglas(),
                    c.getOrDefault(EstatusRegistro.APROBADO, 0L),
                    c.getOrDefault(EstatusRegistro.ENVIADO, 0L) + c.getOrDefault(EstatusRegistro.EN_REVISION, 0L),
                    c.getOrDefault(EstatusRegistro.OBSERVADO, 0L),
                    c.getOrDefault(EstatusRegistro.BORRADOR, 0L));
        }).sorted(Comparator.comparingLong((AvanceSecretaria a) -> a.aprobados() + a.porRevisar() + a.observados() + a.borradores())
                .reversed().thenComparing(AvanceSecretaria::nombre)).toList();
    }

    private List<Grupo> municipios(Filtro f) {
        return f.lista(em, "select m.id, m.clave, m.nombre, count(r) from RegistroEspecial r join r.municipios m",
                        " group by m.id, m.clave, m.nombre order by count(r) desc, m.nombre", Object[].class, 10)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), null)).toList();
    }

    private List<Grupo> colaboracion(Filtro f) {
        return f.lista(em, "select s.id, s.siglas, s.nombre, count(r), sum(r.totalNna) from RegistroEspecial r join r.asociadas s",
                        " group by s.id, s.siglas, s.nombre order by count(r) desc, s.nombre", Object[].class, 10)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), n(x[4]))).toList();
    }

    private List<Grupo> porCobertura(Filtro f) {
        return f.lista(em, "select r.cobertura, count(r), sum(r.totalNna) from RegistroEspecial r",
                        " group by r.cobertura order by r.cobertura", Object[].class)
                .stream().map(x -> new Grupo(null, x[0].toString(), x[0].toString().equals("ESTATAL") ? "Estatal" : "Municipal",
                        n(x[1]), n(x[2]))).toList();
    }

    private long contar(String select, Filtro f, String extra) {
        return n(f.lista(em, select, extra, Long.class).get(0));
    }

    /** WHERE dinámico; los valores siempre van como parámetros, nunca pegados al texto. */
    private record Filtro(String alcance, List<EstatusRegistro> estatus, Integer anio, Integer trimestre,
                          Long secretariaId, Long estrategiaId) {

        Filtro sinEstatus() {
            return new Filtro(alcance, null, anio, trimestre, secretariaId, estrategiaId);
        }

        String where() {
            StringBuilder w = new StringBuilder(" where 1 = 1");
            if (estatus != null) w.append(" and r.estatus in :estatus");
            if (anio != null) w.append(" and r.periodo.anio = :anio");
            if (trimestre != null) w.append(" and r.periodo.trimestre = :trimestre");
            if (secretariaId != null) w.append(" and r.secretaria.id = :secretariaId");
            if (estrategiaId != null) w.append(" and r.estrategia.id = :estrategiaId");
            return w.toString();
        }

        <T> List<T> lista(EntityManager em, String select, String resto, Class<T> tipo) {
            return lista(em, select, resto, tipo, 0);
        }

        <T> List<T> lista(EntityManager em, String select, String resto, Class<T> tipo, int maximo) {
            TypedQuery<T> q = em.createQuery(select + where() + resto, tipo);
            if (estatus != null) q.setParameter("estatus", estatus);
            if (anio != null) q.setParameter("anio", anio);
            if (trimestre != null) q.setParameter("trimestre", trimestre);
            if (secretariaId != null) q.setParameter("secretariaId", secretariaId);
            if (estrategiaId != null) q.setParameter("estrategiaId", estrategiaId);
            if (maximo > 0) q.setMaxResults(maximo);
            return q.getResultList();
        }
    }
}
