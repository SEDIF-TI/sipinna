package com.sippina.gob.mx.service;

import com.sippina.gob.mx.dto.HistorialItem;
import com.sippina.gob.mx.model.EstatusRegistro;
import com.sippina.gob.mx.model.HistorialEspecial;
import com.sippina.gob.mx.model.RegistroEspecial;
import com.sippina.gob.mx.model.Usuario;
import com.sippina.gob.mx.repository.HistorialEspecialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Historial de estatus de los registros del Programa Especial. */
@Service
public class HistorialEspecialService {

    private final HistorialEspecialRepository historialRepository;

    public HistorialEspecialService(HistorialEspecialRepository historialRepository) {
        this.historialRepository = historialRepository;
    }

    @Transactional
    public void registrar(RegistroEspecial r, EstatusRegistro anterior, EstatusRegistro nuevo, String comentario, Usuario u) {
        historialRepository.save(new HistorialEspecial(r, anterior, nuevo, comentario, u));
    }

    @Transactional(readOnly = true)
    public List<HistorialItem> de(Long registroId) {
        return historialRepository.findByRegistroIdOrderByFechaAscIdAsc(registroId).stream()
                .map(h -> new HistorialItem(h.getId(),
                        h.getEstatusAnterior() == null ? null : h.getEstatusAnterior().name(),
                        h.getEstatusNuevo().name(), h.getComentario(), h.getUsuario().getUsername(), h.getFecha()))
                .toList();
    }

    @Transactional(readOnly = true)
    public String ultimaObservacion(RegistroEspecial r) {
        if (r.getEstatus() != EstatusRegistro.OBSERVADO) {
            return null;
        }
        return historialRepository.findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(r.getId(), EstatusRegistro.OBSERVADO)
                .map(HistorialEspecial::getComentario).orElse(null);
    }

    @Transactional
    public void borrarDe(Long registroId) {
        historialRepository.deleteByRegistroId(registroId);
    }
}
