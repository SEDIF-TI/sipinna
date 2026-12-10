package com.sippina.gob.mx.usuario;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.auth.RecuperacionService;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.comun.PaginaResponse;
import com.sippina.gob.mx.comun.Paginacion;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Hay dos roles: ADMINISTRADOR (Secretaría Ejecutiva) y USUARIO (capturista de una dependencia).
 * El administrador crea, edita y desactiva usuarios de los dos roles.
 *
 * Reglas:
 *  - Rol USUARIO: debe tener secretaría, activa, sin otro usuario asignado y que participe
 *    en al menos un programa (si no, no tendría nada que capturar).
 *  - ADMINISTRADOR: no lleva secretaría.
 *  - Username y correo no se repiten.
 *  - Nadie puede desactivarse ni cambiarse el rol a sí mismo.
 *  - Siempre queda al menos un administrador activo.
 *  - Al crear un usuario se le manda un correo de bienvenida con un enlace para definir su contraseña.
 */
@Service
public class UsuarioService {

    private static final String ROL_USUARIO = Rol.USUARIO;
    private static final String ROL_ADMINISTRADOR = Rol.ADMINISTRADOR;
    private static final Set<String> ORDEN_PERMITIDO = Set.of(
            "id", "username", "correo", "activo", "fechaCreacion", "ultimoAcceso", "rol.nombre", "secretaria.nombre");

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final SecretariaRepository secretariaRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoriaService;
    private final RecuperacionService recuperacionService;

    public UsuarioService(UsuarioRepository usuarioRepository,
                          RolRepository rolRepository,
                          SecretariaRepository secretariaRepository,
                          PasswordEncoder passwordEncoder,
                          AuditoriaService auditoriaService,
                          RecuperacionService recuperacionService) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.secretariaRepository = secretariaRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditoriaService = auditoriaService;
        this.recuperacionService = recuperacionService;
    }

    /** Filtros opcionales: q (usuario o correo), rol (USUARIO, ADMINISTRADOR...), activo (true/false). */
    @Transactional(readOnly = true)
    public PaginaResponse<UsuarioResponse> listar(String texto, String rol, Boolean activo, Pageable pageable) {
        Specification<Usuario> filtro = (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (Paginacion.tieneTexto(texto)) {
                String patron = Paginacion.patronContiene(texto);
                condiciones.add(cb.or(
                        cb.like(cb.lower(root.get("username")), patron, '\\'),
                        cb.like(cb.lower(root.get("correo")), patron, '\\')));
            }
            if (Paginacion.tieneTexto(rol)) {
                condiciones.add(cb.equal(root.get("rol").get("nombre"), rol.trim().toUpperCase(Locale.ROOT)));
            }
            if (activo != null) {
                condiciones.add(cb.equal(root.get("activo"), activo));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };
        return PaginaResponse.de(
                usuarioRepository.findAll(filtro, Paginacion.validar(pageable, ORDEN_PERMITIDO)),
                this::aRespuesta);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return aRespuesta(buscar(id));
    }

    @Transactional(readOnly = true)
    public List<String> roles() {
        return rolRepository.findAll().stream().map(Rol::getNombre).sorted().toList();
    }

    @Transactional
    public UsuarioResponse crear(UsuarioCrearRequest datos, String actor) {
        String username = datos.username().trim();
        String correo = datos.correo().trim().toLowerCase();

        for (Usuario otro : usuarioRepository.findAll()) {
            if (otro.getUsername().equalsIgnoreCase(username)) {
                throw NegocioException.conflicto("Ese nombre de usuario ya está en uso");
            }
            if (otro.getCorreo().equalsIgnoreCase(correo)) {
                throw NegocioException.conflicto("Ese correo ya está registrado");
            }
        }

        Rol rol = buscarRol(datos.rol());
        Secretaria secretaria = resolverSecretaria(rol, datos.secretariaId(), null);

        Usuario u = new Usuario();
        u.setUsername(username);
        u.setCorreo(correo);
        u.setPassword(passwordEncoder.encode(datos.password()));
        u.setRol(rol);
        u.setSecretaria(secretaria);
        u.setActivo(true);
        u = usuarioRepository.save(u);

        auditoriaService.registrar(actor, "USUARIO_CREADO", u.getUsername() + " (" + rol.getNombre() + ")");
        // Correo con su usuario y un enlace para poner su propia contraseña (sin SMTP sale en el log)
        recuperacionService.bienvenida(u);
        return aRespuesta(u);
    }

    @Transactional
    public UsuarioResponse editar(Long id, UsuarioEditarRequest datos, String actor) {
        Usuario u = buscar(id);
        String correo = datos.correo().trim().toLowerCase();

        for (Usuario otro : usuarioRepository.findAll()) {
            if (!otro.getId().equals(id) && otro.getCorreo().equalsIgnoreCase(correo)) {
                throw NegocioException.conflicto("Ese correo ya está registrado");
            }
        }

        Rol rol = buscarRol(datos.rol());
        if (u.getUsername().equals(actor) && !rol.getNombre().equals(u.getRol().getNombre())) {
            throw NegocioException.invalido("No puedes cambiar tu propio rol");
        }
        if (!rol.getNombre().equals(ROL_ADMINISTRADOR)) {
            exigirOtroAdministrador(u);
        }

        u.setCorreo(correo);
        u.setRol(rol);
        u.setSecretaria(resolverSecretaria(rol, datos.secretariaId(), id));

        auditoriaService.registrar(actor, "USUARIO_EDITADO", u.getUsername());
        return aRespuesta(u);
    }

    @Transactional
    public UsuarioResponse cambiarEstado(Long id, boolean activo, String actor) {
        Usuario u = buscar(id);
        if (u.getUsername().equals(actor) && !activo) {
            throw NegocioException.invalido("No puedes desactivar tu propia cuenta");
        }
        if (!activo) {
            exigirOtroAdministrador(u);
        }
        u.setActivo(activo);
        auditoriaService.registrar(actor, activo ? "USUARIO_ACTIVADO" : "USUARIO_DESACTIVADO", u.getUsername());
        return aRespuesta(u);
    }

    /** Si "u" es el último administrador activo, no puede dejar de serlo: el sistema quedaría sin quién lo administre. */
    private void exigirOtroAdministrador(Usuario u) {
        boolean esAdminActivo = u.isActivo() && ROL_ADMINISTRADOR.equals(u.getRol().getNombre());
        if (esAdminActivo && usuarioRepository.countByRol_NombreAndActivoTrue(ROL_ADMINISTRADOR) <= 1) {
            throw NegocioException.invalido("Debe quedar al menos un administrador activo");
        }
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> NegocioException.noEncontrado("El usuario no existe"));
    }

    private Rol buscarRol(String nombre) {
        return rolRepository.findAll().stream()
                .filter(r -> r.getNombre().equalsIgnoreCase(nombre.trim()))
                .findFirst()
                .orElseThrow(() -> NegocioException.invalido("El rol no existe: " + nombre));
    }

    /** Aplica la regla de "un usuario por secretaría". */
    private Secretaria resolverSecretaria(Rol rol, Long secretariaId, Long usuarioActualId) {
        if (!ROL_USUARIO.equals(rol.getNombre())) {
            return null; // administradores no pertenecen a una secretaría
        }
        if (secretariaId == null) {
            throw NegocioException.invalido("Un usuario con rol USUARIO debe tener una secretaría");
        }
        Secretaria s = secretariaRepository.findById(secretariaId)
                .orElseThrow(() -> NegocioException.noEncontrado("La secretaría no existe"));
        if (!s.isActivo()) {
            throw NegocioException.invalido("La secretaría está desactivada");
        }
        if (Arrays.stream(Programa.values()).noneMatch(s::participaEn)) {
            throw NegocioException.invalido("La secretaría no participa en PROESPINNA ni en el Programa Especial: "
                    + "márcala en al menos un programa antes de asignarle un capturista");
        }
        for (Usuario otro : usuarioRepository.findAll()) {
            boolean mismaSecretaria = otro.getSecretaria() != null && otro.getSecretaria().getId().equals(secretariaId);
            if (mismaSecretaria && !otro.getId().equals(usuarioActualId)) {
                throw NegocioException.conflicto("Esa secretaría ya tiene asignado al usuario " + otro.getUsername());
            }
        }
        return s;
    }

    private UsuarioResponse aRespuesta(Usuario u) {
        Secretaria s = u.getSecretaria();
        return new UsuarioResponse(
                u.getId(),
                u.getUsername(),
                u.getCorreo(),
                u.getRol().getNombre(),
                s != null ? s.getId() : null,
                s != null ? s.getNombre() : null,
                u.isActivo(),
                u.getFechaCreacion(),
                u.getUltimoAcceso(),
                s == null ? List.of() : Arrays.stream(Programa.values()).filter(s::participaEn).map(Programa::name).toList());
    }
}
