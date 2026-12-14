package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.HistorialItem;
import com.sippina.gob.mx.comun.UltimaObservacion;
import com.sippina.gob.mx.usuario.Usuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Guarda y consulta el historial de estatus de los registros. */
@Service
public class HistorialRegistroService {

    private final HistorialRegistroRepository historialRepository;

    public HistorialRegistroService(HistorialRegistroRepository historialRepository) {
        this.historialRepository = historialRepository;
    }

    @Transactional
    public void registrar(RegistroProespinna r, EstatusRegistro anterior, EstatusRegistro nuevo,
                          String comentario, Usuario usuario) {
        historialRepository.save(new HistorialRegistro(r, anterior, nuevo, comentario, usuario));
    }

    @Transactional(readOnly = true)
    public List<HistorialItem> de(Long registroId) {
        return historialRepository.findByRegistroIdOrderByFechaAscIdAsc(registroId).stream()
                .map(h -> new HistorialItem(
                        h.getId(),
                        h.getEstatusAnterior() == null ? null : h.getEstatusAnterior().name(),
                        h.getEstatusNuevo().name(),
                        h.getComentario(),
                        h.getUsuario().getUsername(),
                        h.getFecha()))
                .toList();
    }

    /** Última observación del registro (comentario, quién y cuándo); null si nunca se observó. */
    @Transactional(readOnly = true)
    public UltimaObservacion ultimaObservacion(RegistroProespinna r) {
        return historialRepository
                .findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(r.getId(), EstatusRegistro.OBSERVADO)
                .map(h -> new UltimaObservacion(h.getComentario(), h.getUsuario().getUsername(), h.getFecha()))
                .orElse(null);
    }

    @Transactional
    public void borrarDe(Long registroId) {
        historialRepository.deleteByRegistroId(registroId);
    }
}
