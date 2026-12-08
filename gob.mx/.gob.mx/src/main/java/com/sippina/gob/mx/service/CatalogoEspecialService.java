package com.sippina.gob.mx.service;

import com.sippina.gob.mx.dto.EstrategiaEspecialCatalogo;
import com.sippina.gob.mx.dto.LineaAccionCatalogo;
import com.sippina.gob.mx.model.LineaAccionEspecial;
import com.sippina.gob.mx.repository.EstrategiaEspecialRepository;
import com.sippina.gob.mx.repository.LineaAccionEspecialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Catálogo del Programa Especial: estrategias con sus líneas de acción anidadas. */
@Service
public class CatalogoEspecialService {

    private final EstrategiaEspecialRepository estrategiaRepository;
    private final LineaAccionEspecialRepository lineaRepository;

    public CatalogoEspecialService(EstrategiaEspecialRepository estrategiaRepository,
                                   LineaAccionEspecialRepository lineaRepository) {
        this.estrategiaRepository = estrategiaRepository;
        this.lineaRepository = lineaRepository;
    }

    @Transactional(readOnly = true)
    public List<EstrategiaEspecialCatalogo> estrategias() {
        // Una sola consulta de líneas, agrupadas en memoria por estrategia (son 27)
        Map<Long, List<LineaAccionEspecial>> porEstrategia = lineaRepository.findByActivoTrueOrderByIdAsc().stream()
                .collect(Collectors.groupingBy(l -> l.getEstrategia().getId()));
        return estrategiaRepository.findByActivoTrueOrderByClaveAsc().stream()
                .map(e -> new EstrategiaEspecialCatalogo(e.getId(), e.getClave(), e.getNombre(),
                        porEstrategia.getOrDefault(e.getId(), List.of()).stream()
                                .map(l -> new LineaAccionCatalogo(l.getId(), l.getClave(), l.getDescripcion(), l.getResponsables()))
                                .toList()))
                .toList();
    }
}
