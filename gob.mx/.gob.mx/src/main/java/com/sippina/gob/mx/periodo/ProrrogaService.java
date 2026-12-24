package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ProrrogaService {

    private final ProrrogaRepository prorrogaRepository;
    private final PeriodoCapturaRepository periodoRepository;
    private final SecretariaRepository secretariaRepository;
    private final AuditoriaService auditoriaService;
    private final UsuarioRepository usuarioRepository;

    public ProrrogaService(ProrrogaRepository prorrogaRepository, PeriodoCapturaRepository periodoRepository,
                           SecretariaRepository secretariaRepository, AuditoriaService auditoriaService,
                           UsuarioRepository usuarioRepository) {
        this.prorrogaRepository = prorrogaRepository;
        this.periodoRepository = periodoRepository;
        this.secretariaRepository = secretariaRepository;
        this.auditoriaService = auditoriaService;
        this.usuarioRepository = usuarioRepository;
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

    /** Periodos donde ese usuario puede capturar: abiertos + los que tienen prórroga vigente para su secretaría. */
    @Transactional(readOnly = true)
    public List<PeriodoCapturableResponse> capturables(String username) {
        LocalDate hoy = LocalDate.now();
        List<PeriodoCapturableResponse> salida = new ArrayList<>();
        Set<Long> incluidos = new HashSet<>();
        for (PeriodoCaptura p : periodoRepository.findByAbiertoTrueOrderByAnioDescTrimestreDesc()) {
            salida.add(aCapturable(p, false, null));
            incluidos.add(p.getId());
        }
        Usuario u = usuarioRepository.findByCorreoOrUsername(username, username).orElse(null);
        if (u != null) {
            Long secId = u.getSecretaria() == null ? null : u.getSecretaria().getId();
            Map<Long, Prorroga> porPeriodo = new HashMap<>();
            for (Prorroga pr : prorrogaRepository.vigentesDe(secId, hoy)) {
                Long pid = pr.getPeriodo().getId();
                if (incluidos.contains(pid)) continue;
                Prorroga actual = porPeriodo.get(pid);
                if (actual == null || pr.getFechaLimite().isAfter(actual.getFechaLimite())) {
                    porPeriodo.put(pid, pr);
                }
            }
            for (Prorroga pr : porPeriodo.values()) {
                salida.add(aCapturable(pr.getPeriodo(), true, pr.getFechaLimite()));
            }
        }
        return salida;
    }

    private static PeriodoCapturableResponse aCapturable(PeriodoCaptura p, boolean viaProrroga, LocalDate hasta) {
        return new PeriodoCapturableResponse(p.getId(), p.getAnio(), p.getTrimestre(), PeriodoService.etiqueta(p),
                p.getFechaInicio(), p.getFechaFin(), p.isAbierto(), viaProrroga, hasta);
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
