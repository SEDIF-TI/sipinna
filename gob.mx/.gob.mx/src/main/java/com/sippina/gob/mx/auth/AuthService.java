package com.sippina.gob.mx.auth;

import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.usuario.Permiso;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final TokenRevocadoRepository tokenRevocadoRepository;
    private final JwtService jwtService;
    private final AuditoriaService auditoriaService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public LoginResponse login(LoginRequest request) {
        // 1. Valida usuario, estado activo y contraseña. Si falla, se audita y se relanza la excepción.
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.identificador(), request.password()));
        } catch (AuthenticationException e) {
            auditoriaService.registrar(request.identificador(), "LOGIN_FALLIDO", null);
            throw e;
        }

        // 2. Ya autenticado: traemos la entidad completa
        Usuario usuario = usuarioRepository
                .findByCorreoOrUsername(request.identificador(), request.identificador())
                .orElseThrow();

        // 3. Último acceso (se guarda solo al terminar, gracias a @Transactional)
        usuario.setUltimoAcceso(LocalDateTime.now());
        auditoriaService.registrar(usuario.getUsername(), "LOGIN_EXITOSO", null);

        // 4. Access Token
        return respuestaConToken(usuario);
    }

    @Transactional(readOnly = true)
    public UsuarioActualResponse usuarioActual(String username) {
        Usuario usuario = usuarioRepository.findByCorreoOrUsername(username, username).orElseThrow();

        return new UsuarioActualResponse(
                usuario.getId(),
                usuario.getUsername(),
                usuario.getCorreo(),
                usuario.getRol().getNombre(),
                usuario.getSecretaria() != null ? usuario.getSecretaria().getNombre() : null,
                nombresDePermisos(usuario),
                usuario.getSecretaria() == null ? List.of() : java.util.Arrays.stream(Programa.values())
                        .filter(usuario.getSecretaria()::participaEn).map(Programa::name).toList(),
                usuario.isDebeCambiarPassword());
    }

    // Cierre de sesión: el token queda en la lista negra hasta que caduque
    @Transactional
    public void logout(String token) {
        Claims claims = jwtService.validarYLeer(token);
        if (!tokenRevocadoRepository.existsByJti(claims.getId())) {
            LocalDateTime expira = LocalDateTime.ofInstant(
                    claims.getExpiration().toInstant(), ZoneId.systemDefault());
            tokenRevocadoRepository.save(new TokenRevocado(claims.getId(), expira));
            auditoriaService.registrar(claims.getSubject(), "LOGOUT", null);
        }
    }

    /**
     * Renueva la sesión antes de que venza: entrega un token nuevo (con su tiempo completo)
     * y manda el actual a la lista negra, para que nunca haya dos tokens vivos de la misma sesión.
     * Un token vencido no llega aquí: el filtro JWT ya lo rechazó con 401 (hay que volver a iniciar sesión).
     */
    @Transactional
    public LoginResponse renovar(String token) {
        Claims claims = jwtService.validarYLeer(token);
        Usuario usuario = usuarioRepository.findByCorreoOrUsername(claims.getSubject(), claims.getSubject())
                .filter(Usuario::isActivo)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));
        if (!tokenRevocadoRepository.existsByJti(claims.getId())) {
            LocalDateTime expira = LocalDateTime.ofInstant(claims.getExpiration().toInstant(), ZoneId.systemDefault());
            tokenRevocadoRepository.save(new TokenRevocado(claims.getId(), expira));
        }
        auditoriaService.registrar(usuario.getUsername(), "SESION_RENOVADA", null);
        return respuestaConToken(usuario);
    }

    /**
     * Cambio de contraseña con la sesión iniciada.
     * El usuario sale del token (nunca del body) y debe demostrar que conoce la contraseña actual.
     * Al terminar, todos los tokens anteriores dejan de servir y se devuelve uno nuevo para seguir dentro.
     */
    @Transactional
    public LoginResponse cambiarPassword(String username, CambiarPasswordRequest datos) {
        Usuario usuario = usuarioRepository.findByCorreoOrUsername(username, username)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));

        // 400 y no 401: un 401 haría que el frontend cerrara la sesión por un simple error de captura
        if (!passwordEncoder.matches(datos.passwordActual(), usuario.getPassword())) {
            auditoriaService.registrar(usuario.getUsername(), "CAMBIO_PASSWORD_FALLIDO", "Contraseña actual incorrecta");
            throw NegocioException.invalido("La contraseña actual no es correcta");
        }
        if (passwordEncoder.matches(datos.nuevaPassword(), usuario.getPassword())) {
            throw NegocioException.invalido("La nueva contraseña debe ser distinta a la actual");
        }

        usuario.cambiarPassword(passwordEncoder.encode(datos.nuevaPassword()));
        auditoriaService.registrar(usuario.getUsername(), "PASSWORD_CAMBIADA", "Se cerraron las demás sesiones");
        return respuestaConToken(usuario);
    }

    private LoginResponse respuestaConToken(Usuario usuario) {
        return new LoginResponse(
                jwtService.generarToken(usuario),
                "Bearer",
                jwtService.getExpiracionSegundos(),
                usuario.getId(),
                usuario.getUsername(),
                usuario.getRol().getNombre(),
                nombresDePermisos(usuario),
                usuario.isDebeCambiarPassword());
    }

    private Set<String> nombresDePermisos(Usuario usuario) {
        return usuario.getRol().getPermisos().stream()
                .map(Permiso::getNombre)
                .collect(Collectors.toSet());
    }
}
