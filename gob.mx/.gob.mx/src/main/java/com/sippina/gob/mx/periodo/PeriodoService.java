package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.NegocioException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class PeriodoService {

    private final PeriodoCapturaRepository periodoRepository;
    private final AuditoriaService auditoriaService;

    public PeriodoService(PeriodoCapturaRepository periodoRepository, AuditoriaService auditoriaService) {
        this.periodoRepository = periodoRepository;
        this.auditoriaService = auditoriaService;
    }

    @Transactional(readOnly = true)
    public List<PeriodoResponse> listar() {
        return periodoRepository.findAllByOrderByAnioDescTrimestreDesc().stream().map(PeriodoService::aRespuesta).toList();
    }

    @Transactional(readOnly = true)
    public List<PeriodoResponse> abiertos() {
        return periodoRepository.findByAbiertoTrueOrderByAnioDescTrimestreDesc().stream().map(PeriodoService::aRespuesta).toList();
    }

    @Transactional
    public PeriodoResponse crear(PeriodoRequest datos, String actor) {
        if (periodoRepository.existsByAnioAndTrimestre(datos.anio(), datos.trimestre())) {
            throw NegocioException.conflicto("Ese trimestre ya fue creado");
        }
        // Trimestre 1 = enero-marzo, 2 = abril-junio, 3 = julio-septiembre, 4 = octubre-diciembre
        LocalDate trimestreInicio = LocalDate.of(datos.anio(), (datos.trimestre() - 1) * 3 + 1, 1);
        LocalDate trimestreFin = trimestreInicio.plusMonths(3).minusDays(1);
        // El administrador puede acotar el rango, pero siempre dentro del trimestre.
        LocalDate inicio = datos.fechaInicio() != null ? datos.fechaInicio() : trimestreInicio;
        LocalDate fin = datos.fechaFin() != null ? datos.fechaFin() : trimestreFin;
        if (inicio.isBefore(trimestreInicio) || fin.isAfter(trimestreFin)) {
            throw NegocioException.invalido("Las fechas deben estar dentro del trimestre.");
        }
        if (fin.isBefore(inicio)) {
            throw NegocioException.invalido("La fecha de fin no puede ser anterior a la de inicio.");
        }
        PeriodoCaptura p = new PeriodoCaptura();
        p.setAnio(datos.anio());
        p.setTrimestre(datos.trimestre());
        p.setFechaInicio(inicio);
        p.setFechaFin(fin);
        p.setAbierto(datos.abierto() == null || datos.abierto());
        p = periodoRepository.save(p);
        auditoriaService.registrar(actor, "PERIODO_CREADO", etiqueta(p));
        return aRespuesta(p);
    }

    @Transactional
    public PeriodoResponse cambiarEstado(Long id, boolean abierto, String actor) {
        PeriodoCaptura p = buscar(id);
        p.setAbierto(abierto);
        auditoriaService.registrar(actor, abierto ? "PERIODO_ABIERTO" : "PERIODO_CERRADO", etiqueta(p));
        return aRespuesta(p);
    }

    /**
     * El periodo que se mandó o, si no se mandó (borrador a medias), el trimestre abierto más reciente.
     */
    public PeriodoCaptura buscarOAbierto(Long id) {
        if (id != null) {
            return buscar(id);
        }
        return periodoRepository.findByAbiertoTrueOrderByAnioDescTrimestreDesc().stream().findFirst()
                .orElseThrow(() -> NegocioException.invalido("No hay un periodo de captura abierto"));
    }

    public PeriodoCaptura buscar(Long id) {
        return periodoRepository.findById(id)
                .orElseThrow(() -> NegocioException.noEncontrado("El periodo no existe"));
    }

    public static String etiqueta(PeriodoCaptura p) {
        return p.getAnio() + " - Trimestre " + p.getTrimestre();
    }

    public static PeriodoResponse aRespuesta(PeriodoCaptura p) {
        return new PeriodoResponse(p.getId(), p.getAnio(), p.getTrimestre(), etiqueta(p),
                p.getFechaInicio(), p.getFechaFin(), p.isAbierto());
    }
}
