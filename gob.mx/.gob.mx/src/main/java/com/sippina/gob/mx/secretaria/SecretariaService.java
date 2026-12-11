package com.sippina.gob.mx.secretaria;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.Paginacion;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SecretariaService {

    private static final Set<String> ORDEN_PERMITIDO = Set.of("id", "nombre", "siglas", "activo");

    private final SecretariaRepository secretariaRepository;
    private final SecretariaBusquedaRepository busquedaRepository;
    private final UsuarioRepository usuarioRepository;
    private final AuditoriaService auditoriaService;

    public SecretariaService(SecretariaRepository secretariaRepository,
                             SecretariaBusquedaRepository busquedaRepository,
                             UsuarioRepository usuarioRepository,
                             AuditoriaService auditoriaService) {
        this.secretariaRepository = secretariaRepository;
        this.busquedaRepository = busquedaRepository;
        this.usuarioRepository = usuarioRepository;
        this.auditoriaService = auditoriaService;
    }

    /** Paginado. Filtros opcionales: q (nombre o siglas), activo (true/false). */
    @Transactional(readOnly = true)
    public PaginaResponse<SecretariaResponse> listar(String texto, Boolean activo, Pageable pageable) {
        // Mapa secretariaId -> username para saber cuáles ya están ocupadas
        Map<Long, String> asignadas = usuarioRepository.findAll().stream()
                .filter(u -> u.getSecretaria() != null)
                .collect(Collectors.toMap(u -> u.getSecretaria().getId(), Usuario::getUsername, (a, b) -> a));

        Specification<Secretaria> filtro = (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (Paginacion.tieneTexto(texto)) {
                String patron = Paginacion.patronContiene(texto);
                condiciones.add(cb.or(
                        cb.like(cb.lower(root.get("nombre")), patron, '\\'),
                        cb.like(cb.lower(root.get("siglas")), patron, '\\')));
            }
            if (activo != null) {
                condiciones.add(cb.equal(root.get("activo"), activo));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };
        return PaginaResponse.de(
                busquedaRepository.findAll(filtro, Paginacion.validar(pageable, ORDEN_PERMITIDO)),
                s -> aRespuesta(s, asignadas.get(s.getId())));
    }

    @Transactional
    public SecretariaResponse crear(SecretariaRequest datos, String actor) {
        validarQueNoSeRepita(datos, null);
        Secretaria s = new Secretaria();
        s.setNombre(datos.nombre().trim());
        s.setSiglas(datos.siglas().trim().toUpperCase());
        s.setActivo(true);
        s.setParticipaProespinna(Boolean.TRUE.equals(datos.participaProespinna()));
        s.setParticipaEspecial(Boolean.TRUE.equals(datos.participaEspecial()));
        s = secretariaRepository.save(s);
        auditoriaService.registrar(actor, "SECRETARIA_CREADA", s.getNombre());
        return aRespuesta(s, null);
    }

    @Transactional
    public SecretariaResponse editar(Long id, SecretariaRequest datos, String actor) {
        Secretaria s = buscar(id);
        validarQueNoSeRepita(datos, id);
        s.setNombre(datos.nombre().trim());
        s.setSiglas(datos.siglas().trim().toUpperCase());
        if (datos.participaProespinna() != null) s.setParticipaProespinna(datos.participaProespinna());
        if (datos.participaEspecial() != null) s.setParticipaEspecial(datos.participaEspecial());
        auditoriaService.registrar(actor, "SECRETARIA_EDITADA", s.getNombre());
        return aRespuesta(s, usuarioDe(id));
    }

    @Transactional
    public SecretariaResponse cambiarEstado(Long id, boolean activo, String actor) {
        Secretaria s = buscar(id);
        s.setActivo(activo);
        auditoriaService.registrar(actor, activo ? "SECRETARIA_ACTIVADA" : "SECRETARIA_DESACTIVADA", s.getNombre());
        return aRespuesta(s, usuarioDe(id));
    }

    Secretaria buscar(Long id) {
        return secretariaRepository.findById(id)
                .orElseThrow(() -> NegocioException.noEncontrado("La secretaría no existe"));
    }

    private void validarQueNoSeRepita(SecretariaRequest datos, Long idActual) {
        for (Secretaria otra : secretariaRepository.findAll()) {
            if (otra.getId().equals(idActual)) continue;
            if (otra.getNombre().equalsIgnoreCase(datos.nombre().trim())) {
                throw NegocioException.conflicto("Ya existe una secretaría con ese nombre");
            }
            if (otra.getSiglas() != null && otra.getSiglas().equalsIgnoreCase(datos.siglas().trim())) {
                throw NegocioException.conflicto("Ya existe una secretaría con esas siglas");
            }
        }
    }

    private String usuarioDe(Long secretariaId) {
        return usuarioRepository.findAll().stream()
                .filter(u -> u.getSecretaria() != null && u.getSecretaria().getId().equals(secretariaId))
                .map(Usuario::getUsername)
                .findFirst().orElse(null);
    }

    private SecretariaResponse aRespuesta(Secretaria s, String usuario) {
        return new SecretariaResponse(s.getId(), s.getNombre(), s.getSiglas(), s.isActivo(),
                s.isParticipaProespinna(), s.isParticipaEspecial(), usuario);
    }
}
