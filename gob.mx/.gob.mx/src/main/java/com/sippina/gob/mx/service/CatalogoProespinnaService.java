package com.sippina.gob.mx.service;

import com.sippina.gob.mx.dto.AccionPuntualCatalogo;
import com.sippina.gob.mx.dto.ItemCatalogo;
import com.sippina.gob.mx.dto.ObjetivoCatalogo;
import com.sippina.gob.mx.model.AccionPuntual;
import com.sippina.gob.mx.model.Estrategia;
import com.sippina.gob.mx.repository.AccionPuntualRepository;
import com.sippina.gob.mx.repository.EstrategiaRepository;
import com.sippina.gob.mx.repository.ObjetivoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Catálogos del formato PROESPINNA 2026: objetivos con estrategias y acciones puntuales. */
@Service
public class CatalogoProespinnaService {

    private static final String PROESPINNA = "PROESPINNA";

    private final ObjetivoRepository objetivoRepository;
    private final EstrategiaRepository estrategiaRepository;
    private final AccionPuntualRepository accionPuntualRepository;

    public CatalogoProespinnaService(ObjetivoRepository objetivoRepository,
                                     EstrategiaRepository estrategiaRepository,
                                     AccionPuntualRepository accionPuntualRepository) {
        this.objetivoRepository = objetivoRepository;
        this.estrategiaRepository = estrategiaRepository;
        this.accionPuntualRepository = accionPuntualRepository;
    }

    @Transactional(readOnly = true)
    public List<ObjetivoCatalogo> objetivos() {
        List<Estrategia> estrategias = estrategiaRepository.findByProgramaAndActivoTrueOrderByIdAsc(PROESPINNA);
        return objetivoRepository.findByProgramaOrderByClaveAsc(PROESPINNA).stream()
                .map(o -> new ObjetivoCatalogo(o.getId(), o.getClave(), o.getNombre(), o.getDescripcion(),
                        estrategias.stream()
                                .filter(e -> e.getObjetivo() != null && e.getObjetivo().getId().equals(o.getId()))
                                .map(e -> new ItemCatalogo(e.getId(), e.getClave(), e.getDescripcion()))
                                .toList()))
                .toList();
    }

    /** Sin estrategiaId devuelve las 145; con estrategiaId solo las de esa estrategia. */
    @Transactional(readOnly = true)
    public List<AccionPuntualCatalogo> accionesPuntuales(Long estrategiaId) {
        List<AccionPuntual> acciones = estrategiaId == null
                ? accionPuntualRepository.findByActivoTrueOrderByIdAsc()
                : accionPuntualRepository.findByEstrategiaIdAndActivoTrueOrderByIdAsc(estrategiaId);
        return acciones.stream()
                .map(a -> new AccionPuntualCatalogo(a.getId(), a.getClave(), a.getDescripcion(),
                        a.getEstrategia().getId(), a.getEstrategia().getClave()))
                .toList();
    }
}
