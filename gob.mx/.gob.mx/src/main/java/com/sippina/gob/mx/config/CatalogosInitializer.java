package com.sippina.gob.mx.config;

import com.sippina.gob.mx.model.AccionPuntual;
import com.sippina.gob.mx.model.Estrategia;
import com.sippina.gob.mx.model.Municipio;
import com.sippina.gob.mx.model.Objetivo;
import com.sippina.gob.mx.model.Secretaria;
import com.sippina.gob.mx.repository.AccionPuntualRepository;
import com.sippina.gob.mx.repository.EstrategiaRepository;
import com.sippina.gob.mx.repository.MunicipioRepository;
import com.sippina.gob.mx.repository.ObjetivoRepository;
import com.sippina.gob.mx.repository.SecretariaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Carga los catálogos desde src/main/resources/catalogos/*.csv (separados por |).
 * Cada paso es idempotente: solo carga si la tabla aún no tiene esos datos.
 */
@Component
public class CatalogosInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogosInitializer.class);
    private static final String PROESPINNA = "PROESPINNA";

    private final EstrategiaRepository estrategiaRepository;
    private final MunicipioRepository municipioRepository;
    private final ObjetivoRepository objetivoRepository;
    private final AccionPuntualRepository accionPuntualRepository;
    private final SecretariaRepository secretariaRepository;

    public CatalogosInitializer(EstrategiaRepository estrategiaRepository,
                                MunicipioRepository municipioRepository,
                                ObjetivoRepository objetivoRepository,
                                AccionPuntualRepository accionPuntualRepository,
                                SecretariaRepository secretariaRepository) {
        this.estrategiaRepository = estrategiaRepository;
        this.municipioRepository = municipioRepository;
        this.objetivoRepository = objetivoRepository;
        this.accionPuntualRepository = accionPuntualRepository;
        this.secretariaRepository = secretariaRepository;
    }

    @Override
    @Transactional
    public void run(String... args) throws IOException {
        cargarMunicipios();
        cargarEstrategias();
        cargarObjetivosYEnlazarEstrategias();
        cargarAccionesPuntuales();
        cargarDependenciasOficiales();
    }

    private void cargarMunicipios() throws IOException {
        if (municipioRepository.count() > 0) return;
        List<Municipio> municipios = new ArrayList<>();
        for (String[] fila : leer("catalogos/municipios-puebla.csv", 2)) {
            municipios.add(new Municipio(fila[0], fila[1]));
        }
        municipioRepository.saveAll(municipios);
        log.info("Catálogo de municipios cargado: {}", municipios.size());
    }

    private void cargarEstrategias() throws IOException {
        if (estrategiaRepository.count() > 0) return;
        List<Estrategia> estrategias = new ArrayList<>();
        for (String[] fila : leer("catalogos/estrategias-proespinna.csv", 2)) {
            estrategias.add(new Estrategia(PROESPINNA, fila[0], fila[1]));
        }
        estrategiaRepository.saveAll(estrategias);
        log.info("Catálogo de estrategias PROESPINNA cargado: {}", estrategias.size());
    }

    /** Crea los 4 objetivos y liga cada estrategia por el primer número de su clave (1.3 -> objetivo 1). */
    private void cargarObjetivosYEnlazarEstrategias() throws IOException {
        if (objetivoRepository.findByProgramaOrderByClaveAsc(PROESPINNA).isEmpty()) {
            List<Objetivo> objetivos = new ArrayList<>();
            for (String[] fila : leer("catalogos/objetivos-proespinna.csv", 3)) {
                objetivos.add(new Objetivo(PROESPINNA, fila[0], fila[1], fila[2]));
            }
            objetivoRepository.saveAll(objetivos);
            log.info("Catálogo de objetivos prioritarios cargado: {}", objetivos.size());
        }
        Map<String, Objetivo> porClave = objetivoRepository.findByProgramaOrderByClaveAsc(PROESPINNA).stream()
                .collect(Collectors.toMap(Objetivo::getClave, Function.identity()));
        int enlazadas = 0;
        for (Estrategia e : estrategiaRepository.findAll()) {
            if (PROESPINNA.equals(e.getPrograma()) && e.getObjetivo() == null) {
                Objetivo o = porClave.get(e.getClave().split("\\.")[0]);
                if (o != null) {
                    e.setObjetivo(o);
                    enlazadas++;
                }
            }
        }
        if (enlazadas > 0) log.info("Estrategias ligadas a su objetivo: {}", enlazadas);
    }

    /** Liga cada acción a su estrategia por los dos primeros números (3.5.6 -> estrategia 3.5). */
    private void cargarAccionesPuntuales() throws IOException {
        if (accionPuntualRepository.count() > 0) return;
        Map<String, Estrategia> estrategias = estrategiaRepository.findAll().stream()
                .filter(e -> PROESPINNA.equals(e.getPrograma()))
                .collect(Collectors.toMap(Estrategia::getClave, Function.identity()));
        List<AccionPuntual> acciones = new ArrayList<>();
        for (String[] fila : leer("catalogos/acciones-puntuales-proespinna.csv", 2)) {
            String[] partes = fila[0].split("\\.");
            Estrategia e = estrategias.get(partes[0] + "." + partes[1]);
            if (e == null) {
                log.warn("Acción {} sin estrategia; se omite", fila[0]);
                continue;
            }
            acciones.add(new AccionPuntual(fila[0], fila[1], e));
        }
        accionPuntualRepository.saveAll(acciones);
        log.info("Catálogo de acciones puntuales cargado: {}", acciones.size());
    }

    /**
     * Da de alta las dependencias de los formatos 2026. Solo corre la primera vez:
     * si ya existe alguna de ellas, no toca nada (el superadmin las administra después).
     */
    private void cargarDependenciasOficiales() throws IOException {
        List<String[]> filas = leer("catalogos/dependencias-oficiales.csv", 3);
        List<Secretaria> existentes = secretariaRepository.findAll();
        boolean yaCargadas = existentes.stream()
                .anyMatch(s -> filas.stream().anyMatch(f -> f[0].equalsIgnoreCase(s.getNombre())));
        if (yaCargadas) return;

        List<Secretaria> nuevas = new ArrayList<>();
        for (String[] fila : filas) {
            String siglas = fila[1].isBlank() ? null : fila[1];
            boolean siglasOcupadas = siglas != null && existentes.stream()
                    .anyMatch(s -> siglas.equalsIgnoreCase(s.getSiglas()));
            Secretaria s = new Secretaria();
            s.setNombre(fila[0]);
            s.setSiglas(siglasOcupadas ? null : siglas);
            s.setActivo(true);
            nuevas.add(s);
        }
        secretariaRepository.saveAll(nuevas);
        log.info("Dependencias oficiales dadas de alta: {}", nuevas.size());
    }

    private List<String[]> leer(String ruta, int columnas) throws IOException {
        List<String[]> filas = new ArrayList<>();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(
                new ClassPathResource(ruta).getInputStream(), StandardCharsets.UTF_8))) {
            String linea;
            while ((linea = br.readLine()) != null) {
                if (linea.isBlank()) continue;
                String[] partes = linea.strip().split("\\|", columnas);
                if (partes.length < columnas) {
                    String[] completa = new String[columnas];
                    for (int i = 0; i < columnas; i++) completa[i] = i < partes.length ? partes[i] : "";
                    partes = completa;
                }
                filas.add(partes);
            }
        }
        return filas;
    }
}
