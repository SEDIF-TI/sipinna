package com.sippina.gob.mx.config;

import com.sippina.gob.mx.model.EstrategiaEspecial;
import com.sippina.gob.mx.model.LineaAccionEspecial;
import com.sippina.gob.mx.repository.EstrategiaEspecialRepository;
import com.sippina.gob.mx.repository.LineaAccionEspecialRepository;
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

/**
 * Carga el catálogo del Programa Especial (3 estrategias y 27 líneas de acción) desde CSV.
 * Fuente: columnas ocultas BJ y BU del Excel "Seguimiento a Programa Especial NNA".
 * Idempotente: solo inserta lo que falta, por clave.
 */
@Component
public class CatalogoEspecialInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogoEspecialInitializer.class);

    private final EstrategiaEspecialRepository estrategiaRepository;
    private final LineaAccionEspecialRepository lineaRepository;

    public CatalogoEspecialInitializer(EstrategiaEspecialRepository estrategiaRepository,
                                       LineaAccionEspecialRepository lineaRepository) {
        this.estrategiaRepository = estrategiaRepository;
        this.lineaRepository = lineaRepository;
    }

    @Override
    @Transactional
    public void run(String... args) throws IOException {
        int estrategias = 0;
        for (String[] f : leer("catalogos/estrategias-especial.csv", 2)) {
            if (estrategiaRepository.findByClave(f[0]).isEmpty()) {
                estrategiaRepository.save(new EstrategiaEspecial(f[0], f[1]));
                estrategias++;
            }
        }
        int lineas = 0;
        for (String[] f : leer("catalogos/lineas-accion-especial.csv", 3)) {
            if (lineaRepository.findByClave(f[0]).isPresent()) {
                continue;
            }
            // La estrategia es la clave sin su último número: 1.1.1.2.7 -> 1.1.1.2
            String claveEstrategia = f[0].substring(0, f[0].lastIndexOf('.'));
            var estrategia = estrategiaRepository.findByClave(claveEstrategia);
            if (estrategia.isEmpty()) {
                log.warn("Línea de acción {} sin estrategia {}: se omite", f[0], claveEstrategia);
                continue;
            }
            LineaAccionEspecial l = new LineaAccionEspecial();
            l.setClave(f[0]);
            l.setDescripcion(f[1]);
            l.setResponsables(f[2].isBlank() ? null : f[2]);
            l.setEstrategia(estrategia.get());
            lineaRepository.save(l);
            lineas++;
        }
        log.info("Catálogo del Programa Especial: {} estrategias y {} líneas de acción nuevas", estrategias, lineas);
    }

    private java.util.List<String[]> leer(String ruta, int columnas) throws IOException {
        java.util.List<String[]> filas = new java.util.ArrayList<>();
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
