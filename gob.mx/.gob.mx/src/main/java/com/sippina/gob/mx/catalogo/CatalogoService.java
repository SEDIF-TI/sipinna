package com.sippina.gob.mx.catalogo;

import com.sippina.gob.mx.comun.ItemCatalogo;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CatalogoService {

    private final EstrategiaRepository estrategiaRepository;
    private final MunicipioRepository municipioRepository;
    private final SecretariaRepository secretariaRepository;

    public CatalogoService(EstrategiaRepository estrategiaRepository, MunicipioRepository municipioRepository,
                           SecretariaRepository secretariaRepository) {
        this.estrategiaRepository = estrategiaRepository;
        this.municipioRepository = municipioRepository;
        this.secretariaRepository = secretariaRepository;
    }

    @Transactional(readOnly = true)
    public List<ItemCatalogo> estrategias(String programa) {
        return estrategiaRepository.findByProgramaAndActivoTrueOrderByIdAsc(programa.toUpperCase()).stream()
                .map(e -> new ItemCatalogo(e.getId(), e.getClave(), e.getDescripcion()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ItemCatalogo> municipios() {
        return municipioRepository.findAllByOrderByNombreAsc().stream()
                .map(m -> new ItemCatalogo(m.getId(), m.getClave(), m.getNombre()))
                .toList();
    }

    /** Secretarías activas, para elegir la dependencia asociada. Solo siglas y nombre. */
    @Transactional(readOnly = true)
    /** programa = null: todas las activas; PROESPINNA o ESPECIAL: solo las que participan en él. */
    public List<ItemCatalogo> secretarias(Programa programa) {
        return secretariaRepository.participantes(programa).stream()
                .map(s -> new ItemCatalogo(s.getId(), s.getSiglas(), s.getNombre()))
                .toList();
    }
}
