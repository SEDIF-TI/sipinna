package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProrrogaService {

    private final ProrrogaRepository prorrogaRepository;
    private final PeriodoCapturaRepository periodoRepository;
    private final SecretariaRepository secretariaRepository;
    private final AuditoriaService auditoriaService;

    public ProrrogaService(ProrrogaRepository prorrogaRepository, PeriodoCapturaRepository periodoRepository,
                           SecretariaRepository secretariaRepository, AuditoriaService auditoriaService) {
        this.prorrogaRepository = prorrogaRepository;
        this.periodoRepository = periodoRepository;
        this.secretariaRepository = secretariaRepository;
        this.auditoriaService = auditoriaService;
    }

    @Transactional(readOnly = true)
    public List<ProrrogaResponse> listar(Long periodoId) {
        LocalDate hoy = LocalDate.now();
        return prorrogaRepository.findByPeriodoIdOrderByFechaLimiteDesc(periodoId).stream()
                .map(p -> aRespuesta(p, hoy)).toList();
    }

    /** Si esa secretaria puede capturar ese periodo cerrado hoy por una prorroga vigente. */
    @Transactional(readOnly = true)
    public boolean vigente(Long periodoId, Long secretariaId, LocalDate hoy) {
        return prorrogaRepository.existeVigente(periodoId, secretariaId, hoy);
    }

    @Transactional
    public List<ProrrogaResponse> crear(Long periodoId, ProrrogaRequest datos, String actor) {
        PeriodoCaptura periodo = periodoRepository.findById(periodoId)
                .orElseThrow(() -> NegocioException.noEncontrado("El periodo no existe"));
        if (datos.fechaLimite().isBefore(LocalDate.now())) {
            throw NegocioException.invalido("La fecha límite no puede estar en el pasado");
        }
        LocalDateTime ahora = LocalDateTime.now();
        List<Prorroga> creadas = new ArrayList<>();
        if (Boolean.TRUE.equals(datos.paraTodas())) {
            creadas.add(guardar(periodo, null, datos.fechaLimite(), actor, ahora));
            auditoriaService.registrar(actor, "PRORROGA_CREADA", PeriodoService.etiqueta(periodo) + " · todas");
        } else {
            if (datos.secretariaIds() == null || datos.secretariaIds().isEmpty()) {
                throw NegocioException.invalido("Elige al menos una secretaría o marca «todas»");
            }
            for (Long sid : datos.secretariaIds()) {
                Secretaria sec = secretariaRepository.findById(sid)
                        .orElseThrow(() -> NegocioException.invalido("La secretaría no existe"));
                creadas.add(guardar(periodo, sec, datos.fechaLimite(), actor, ahora));
            }
            auditoriaService.registrar(actor, "PRORROGA_CREADA",
                    PeriodoService.etiqueta(periodo) + " · " + creadas.size() + " secretaría(s)");
        }
        LocalDate hoy = LocalDate.now();
        return creadas.stream().map(p -> aRespuesta(p, hoy)).toList();
    }

    @Transactional
    public void eliminar(Long id, String actor) {
        Prorroga p = prorrogaRepository.findById(id)
                .orElseThrow(() -> NegocioException.noEncontrado("La prórroga no existe"));
        prorrogaRepository.delete(p);
        auditoriaService.registrar(actor, "PRORROGA_ELIMINADA", PeriodoService.etiqueta(p.getPeriodo()));
    }

    private Prorroga guardar(PeriodoCaptura periodo, Secretaria sec, LocalDate fechaLimite, String actor, LocalDateTime ahora) {
        Prorroga p = new Prorroga();
        p.setPeriodo(periodo);
        p.setSecretaria(sec);
        p.setFechaLimite(fechaLimite);
        p.setCreadoPor(actor);
        p.setFechaCreacion(ahora);
        return prorrogaRepository.save(p);
    }

    private static ProrrogaResponse aRespuesta(Prorroga p, LocalDate hoy) {
        return new ProrrogaResponse(
                p.getId(),
                p.getPeriodo().getId(),
                p.getSecretaria() == null ? null : p.getSecretaria().getId(),
                p.getSecretaria() == null ? "Todas las secretarías" : p.getSecretaria().getNombre(),
                p.getFechaLimite(),
                p.getCreadoPor(),
                !p.getFechaLimite().isBefore(hoy));
    }
}
