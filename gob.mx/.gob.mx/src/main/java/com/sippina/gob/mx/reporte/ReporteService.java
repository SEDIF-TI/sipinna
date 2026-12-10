package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.proespinna.RegistroProespinna;
import com.sippina.gob.mx.reporte.ReporteProespinnaResponse.*;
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
 * Reportes del formato PROESPINNA. Todas las sumas las hace PostgreSQL con GROUP BY:
 * a Java solo llegan unas cuantas filas ya agregadas, nunca los miles de registros.
 *
 * Las consultas se arman en JPQL con un WHERE dinámico: cada filtro se agrega
 * solo si viene en la URL (mismo principio que las Specification de la paginación).
 */
@Service
public class ReporteService {

    private static final String[] RANGOS = {"0-5", "6-8", "9-11", "12-14", "15-17"};

    @PersistenceContext
    private EntityManager em;

    private final ReporteComun comun;
    private final SecretariaRepository secretariaRepository;

    public ReporteService(ReporteComun comun, SecretariaRepository secretariaRepository) {
        this.comun = comun;
        this.secretariaRepository = secretariaRepository;
    }

    /**
     * @param global true si el usuario tiene VER_REPORTES (Ejecutiva). Si no, solo ve SU secretaría,
     *               aunque mande otro secretariaId en la URL.
     */
    @Transactional(readOnly = true)
    public ReporteProespinnaResponse proespinna(String username, boolean global, String alcance,
                                                Integer anio, Integer trimestre, Long secretariaId, Long objetivoId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, objetivoId);
        Filtro sinEstatus = f.sinEstatus();
        secretariaId = f.secretariaId();

        return new ReporteProespinnaResponse(
                new Filtros(f.alcance(), anio, trimestre, secretariaId, objetivoId),
                resumen(f, secretariaId, objetivoId),
                poblacion(f),
                porObjetivo(f, objetivoId),
                porEstrategia(f),
                porMes(f, trimestre),
                avance(sinEstatus, secretariaId),
                cobertura(f, objetivoId),
                municipios(f),
                colaboracion(f),
                contar("select count(r) from RegistroProespinna r", f,
                        " and r.otrasAsociadas is not null and r.otrasAsociadas <> ''"),
                porCobertura(f));
    }

    /**
     * Los registros completos que entran en el reporte, con los MISMOS filtros que las gráficas
     * (así el Excel y la pantalla siempre cuadran). Ordenados como se lee el formato oficial.
     */
    @Transactional(readOnly = true)
    public List<RegistroProespinna> registros(String username, boolean global, String alcance,
                                              Integer anio, Integer trimestre, Long secretariaId, Long objetivoId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, objetivoId);
        return f.lista(em, "select r from RegistroProespinna r",
                " order by r.secretaria.nombre, r.estrategia.id, r.fechaInicio, r.id", RegistroProespinna.class);
    }

    /**
     * Informe de Acciones de PROESPINNA (trimestral, o anual sin trimestre): servicios prestados por dependencia.
     * Mismos filtros que las gráficas, sin objetivo, porque el informe es por dependencia.
     */
    @Transactional(readOnly = true)
    public ServiciosPrestadosResponse servicios(String username, boolean global, String alcance,
                                                Integer anio, Integer trimestre, Long secretariaId) {
        Filtro f = filtro(username, global, alcance, anio, trimestre, secretariaId, null);
        List<RegistroProespinna> registros = registros(username, global, alcance, anio, trimestre, secretariaId, null);
        return ServiciosPrestadosResponse.armar(Programa.PROESPINNA,
                new ServiciosPrestadosResponse.FiltrosInforme(f.alcance(), anio, trimestre, f.secretariaId()), anio, trimestre,
                participantes(f.secretariaId()), registros.stream().map(ServiciosPrestadosResponse::de).toList());
    }

    /** Las dependencias que deben aparecer en el informe: las participantes de PROESPINNA, o solo la filtrada. */
    @Transactional(readOnly = true)
    public List<Secretaria> participantes(String username, boolean global, Long secretariaId) {
        return participantes(comun.secretariaPermitida(username, global, secretariaId));
    }

    private List<Secretaria> participantes(Long secretariaId) {
        return secretariaId != null
                ? secretariaRepository.findById(secretariaId).map(List::of).orElse(List.of())
                : secretariaRepository.participantes(Programa.PROESPINNA);
    }

    /** Valida los parámetros y arma el filtro. A quien no tiene VER_REPORTES se le fija su secretaría. */
    private Filtro filtro(String username, boolean global, String alcance,
                          Integer anio, Integer trimestre, Long secretariaId, Long objetivoId) {
        String alcanceNormalizado = ReporteComun.normalizarAlcance(alcance);
        List<EstatusRegistro> estatus = ReporteComun.estatus(alcanceNormalizado);
        ReporteComun.validarTrimestre(trimestre);
        return new Filtro(alcanceNormalizado, estatus, anio, trimestre,
                comun.secretariaPermitida(username, global, secretariaId), objetivoId);
    }

    // ---------- cada gráfica ----------

    private Resumen resumen(Filtro f, Long secretariaId, Long objetivoId) {
        Object[] fila = f.lista(em, "select count(r), sum(r.totalNna), sum(r.numeroActividades), count(distinct r.secretaria.id)"
                + " from RegistroProespinna r", "", Object[].class).get(0);

        long accionesTotal = objetivoId == null
                ? em.createQuery("select count(ap) from AccionPuntual ap where ap.activo = true", Long.class).getSingleResult()
                : em.createQuery("select count(ap) from AccionPuntual ap where ap.activo = true and ap.estrategia.objetivo.id = :o", Long.class)
                    .setParameter("o", objetivoId).getSingleResult();
        long secretariasActivas = secretariaId != null ? 1 : secretariaRepository.participantes(Programa.PROESPINNA).size();

        return new Resumen(
                n(fila[0]), n(fila[1]), n(fila[2]), n(fila[3]), secretariasActivas,
                contar("select count(distinct ap.id) from RegistroProespinna r join r.accionPuntualCatalogo ap", f, ""),
                accionesTotal,
                contar("select count(distinct m.id) from RegistroProespinna r join r.municipios m", f, ""),
                em.createQuery("select count(m) from Municipio m", Long.class).getSingleResult());
    }

    private List<RangoEdad> poblacion(Filtro f) {
        Object[] s = f.lista(em, "select sum(r.beneficiarios.ninas0a5), sum(r.beneficiarios.ninas6a8), sum(r.beneficiarios.ninas9a11),"
                + " sum(r.beneficiarios.adolescentesMujeres12a14), sum(r.beneficiarios.adolescentesMujeres15a17),"
                + " sum(r.beneficiarios.ninos0a5), sum(r.beneficiarios.ninos6a8), sum(r.beneficiarios.ninos9a11),"
                + " sum(r.beneficiarios.adolescentesHombres12a14), sum(r.beneficiarios.adolescentesHombres15a17)"
                + " from RegistroProespinna r", "", Object[].class).get(0);
        List<RangoEdad> rangos = new ArrayList<>();
        for (int i = 0; i < RANGOS.length; i++) {
            rangos.add(new RangoEdad(RANGOS[i], n(s[i]), n(s[i + 5])));
        }
        return rangos;
    }

    /** Siempre los 4 objetivos (o el filtrado), aunque tengan 0: una barra en cero también informa. */
    private List<Grupo> porObjetivo(Filtro f, Long objetivoId) {
        Map<Long, Object[]> sumas = f.lista(em, "select o.id, count(r), sum(r.totalNna) from RegistroProespinna r"
                        + " join r.estrategia e join e.objetivo o", " group by o.id", Object[].class)
                .stream().collect(Collectors.toMap(x -> (Long) x[0], x -> x));
        String jpql = "select o.id, o.clave, o.nombre from Objetivo o where o.programa = 'PROESPINNA'"
                + (objetivoId != null ? " and o.id = :o" : "") + " order by o.clave";
        TypedQuery<Object[]> q = em.createQuery(jpql, Object[].class);
        if (objetivoId != null) q.setParameter("o", objetivoId);
        return q.getResultList().stream().map(o -> {
            Object[] s = sumas.get((Long) o[0]);
            return new Grupo((Long) o[0], (String) o[1], (String) o[2], s == null ? 0 : n(s[1]), s == null ? 0L : n(s[2]));
        }).toList();
    }

    private List<Grupo> porEstrategia(Filtro f) {
        return f.lista(em, "select e.id, e.clave, e.descripcion, count(r), sum(r.totalNna) from RegistroProespinna r join r.estrategia e",
                        " group by e.id, e.clave, e.descripcion order by e.id", Object[].class)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), n(x[4]))).toList();
    }

    /** 12 meses (o los 3 del trimestre filtrado), con ceros donde no hubo actividad. */
    private List<Mes> porMes(Filtro f, Integer trimestre) {
        Map<Integer, Object[]> sumas = f.lista(em, "select r.mesReportado, count(r), sum(r.totalNna) from RegistroProespinna r",
                        " and r.mesReportado is not null group by r.mesReportado", Object[].class)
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

    /** Todas las secretarías activas, también las que no han capturado nada (son justo las que hay que ver). */
    private List<AvanceSecretaria> avance(Filtro sinEstatus, Long secretariaId) {
        Map<Long, Map<EstatusRegistro, Long>> conteos = new HashMap<>();
        sinEstatus.lista(em, "select r.secretaria.id, r.estatus, count(r) from RegistroProespinna r",
                        " group by r.secretaria.id, r.estatus", Object[].class)
                .forEach(x -> conteos.computeIfAbsent((Long) x[0], k -> new EnumMap<>(EstatusRegistro.class))
                        .put((EstatusRegistro) x[1], n(x[2])));

        List<Secretaria> secretarias = secretariaId != null
                ? secretariaRepository.findById(secretariaId).map(List::of).orElse(List.of())
                : secretariaRepository.participantes(Programa.PROESPINNA);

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

    /** Cuántas de las acciones puntuales del catálogo ya tienen al menos un reporte, por objetivo. */
    private List<CoberturaObjetivo> cobertura(Filtro f, Long objetivoId) {
        Map<String, Long> atendidas = f.lista(em, "select o.clave, count(distinct ap.id) from RegistroProespinna r"
                        + " join r.accionPuntualCatalogo ap join ap.estrategia e join e.objetivo o", " group by o.clave", Object[].class)
                .stream().collect(Collectors.toMap(x -> (String) x[0], x -> n(x[1])));
        String jpql = "select o.clave, o.nombre, count(ap) from AccionPuntual ap join ap.estrategia e join e.objetivo o"
                + " where ap.activo = true" + (objetivoId != null ? " and o.id = :o" : "")
                + " group by o.clave, o.nombre order by o.clave";
        TypedQuery<Object[]> q = em.createQuery(jpql, Object[].class);
        if (objetivoId != null) q.setParameter("o", objetivoId);
        return q.getResultList().stream()
                .map(x -> new CoberturaObjetivo((String) x[0], (String) x[1], atendidas.getOrDefault((String) x[0], 0L), n(x[2])))
                .toList();
    }

    /** Top 10 municipios por número de acciones (solo acciones municipales tienen municipios). */
    private List<Grupo> municipios(Filtro f) {
        return f.lista(em, "select m.id, m.clave, m.nombre, count(r) from RegistroProespinna r join r.municipios m",
                        " group by m.id, m.clave, m.nombre order by count(r) desc, m.nombre", Object[].class, 10)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), null)).toList();
    }

    /** Top 10 dependencias del catálogo que más aparecen como asociadas. */
    private List<Grupo> colaboracion(Filtro f) {
        return f.lista(em, "select s.id, s.siglas, s.nombre, count(r), sum(r.totalNna) from RegistroProespinna r join r.asociadas s",
                        " group by s.id, s.siglas, s.nombre order by count(r) desc, s.nombre", Object[].class, 10)
                .stream().map(x -> new Grupo((Long) x[0], (String) x[1], (String) x[2], n(x[3]), n(x[4]))).toList();
    }

    private List<Grupo> porCobertura(Filtro f) {
        return f.lista(em, "select r.cobertura, count(r), sum(r.totalNna) from RegistroProespinna r",
                        " group by r.cobertura order by r.cobertura", Object[].class)
                .stream().map(x -> new Grupo(null, x[0].toString(), x[0].toString().equals("ESTATAL") ? "Estatal" : "Municipal",
                        n(x[1]), n(x[2]))).toList();
    }

    // ---------- utilidades ----------

    private long contar(String select, Filtro f, String extra) {
        return n(f.lista(em, select, extra, Long.class).get(0));
    }

    /**
     * El WHERE común a todas las gráficas. Solo se agrega cada condición si el filtro viene;
     * los valores van como parámetros (:anio), nunca pegados al texto: así no hay inyección SQL.
     */
    private record Filtro(String alcance, List<EstatusRegistro> estatus, Integer anio, Integer trimestre,
                          Long secretariaId, Long objetivoId) {

        /** Mismo filtro sin condición de estatus (para el avance de entrega). */
        Filtro sinEstatus() {
            return new Filtro(alcance, null, anio, trimestre, secretariaId, objetivoId);
        }

        String where() {
            StringBuilder w = new StringBuilder(" where 1 = 1");
            if (estatus != null) w.append(" and r.estatus in :estatus");
            if (anio != null) w.append(" and r.periodo.anio = :anio");
            if (trimestre != null) w.append(" and r.periodo.trimestre = :trimestre");
            if (secretariaId != null) w.append(" and r.secretaria.id = :secretariaId");
            if (objetivoId != null) w.append(" and r.estrategia.objetivo.id = :objetivoId");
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
            if (objetivoId != null) q.setParameter("objetivoId", objetivoId);
            if (maximo > 0) q.setMaxResults(maximo);
            return q.getResultList();
        }
    }
}
