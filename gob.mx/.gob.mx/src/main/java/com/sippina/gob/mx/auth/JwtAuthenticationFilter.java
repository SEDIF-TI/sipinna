package com.sippina.gob.mx.auth;

import com.sippina.gob.mx.usuario.UsuarioRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String PREFIJO = "Bearer ";

    /** Lo único que puede usar un usuario que todavía debe cambiar su contraseña. */
    private static final java.util.Set<String> RUTAS_PRIMER_INGRESO = java.util.Set.of(
            "/api/auth/me", "/api/auth/cambiar-password", "/api/auth/logout", "/api/auth/renovar");

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final TokenRevocadoRepository tokenRevocadoRepository;
    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        // 1. ¿Trae token? Si no, sigue sin usuario (una ruta protegida responderá 401)
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(PREFIJO)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = header.substring(PREFIJO.length());

        try {
            // 2. Firma y expiración. Si falla, lanza JwtException
            Claims claims = jwtService.validarYLeer(token);

            // 3. ¿Se cerró sesión con este token? Entonces queda sin autenticar
            if (tokenRevocadoRepository.existsByJti(claims.getId())) {
                filterChain.doFilter(request, response);
                return;
            }

            String username = claims.getSubject();

            // 3b. ¿El token se emitió ANTES del último cambio de contraseña? Ya no sirve
            if (username != null && emitidoAntesDelCambio(claims, username)) {
                filterChain.doFilter(request, response);
                return;
            }

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                // 4. Datos ACTUALES de la base: rol, permisos y si sigue activo
                UserDetails usuario = userDetailsService.loadUserByUsername(username);

                if (usuario.isEnabled()) {
                    // 5. Le decimos a Spring quién hace esta petición
                    UsernamePasswordAuthenticationToken autenticacion =
                            new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities());
                    autenticacion.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(autenticacion);

                    // 5b. Primer ingreso: mientras no cambie la contraseña asignada, solo puede
                    //     ver su perfil, cambiarla, renovar o cerrar sesión. Todo lo demás: 403.
                    if (!RUTAS_PRIMER_INGRESO.contains(request.getRequestURI())
                            && Boolean.TRUE.equals(usuarioRepository.debeCambiarPassword(usuario.getUsername()))) {
                        responderCambioRequerido(request, response);
                        return;
                    }
                }
            }
        } catch (JwtException | UsernameNotFoundException e) {
            // Token alterado, caducado o de un usuario que ya no existe: queda sin autenticar
            SecurityContextHolder.clearContext();
        }

        // 6. Continúa hacia el controller (o hacia el 401, si no quedó autenticado)
        filterChain.doFilter(request, response);
    }

    /** 403 con un código fijo para que el frontend sepa que debe mandarlo a "Cambiar contraseña". */
    private static void responderCambioRequerido(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("""
                {"status":403,"error":"Forbidden","codigo":"CAMBIO_PASSWORD_REQUERIDO","mensaje":"Debes cambiar tu contraseña antes de continuar","ruta":"%s","detalles":null}"""
                .formatted(request.getRequestURI().replace("\"", "")));
    }

    private boolean emitidoAntesDelCambio(Claims claims, String username) {
        LocalDateTime cambio = usuarioRepository.passwordCambiadaEn(username);
        if (cambio == null || claims.getIssuedAt() == null) {
            return false;
        }
        return claims.getIssuedAt().toInstant().isBefore(cambio.atZone(ZoneId.systemDefault()).toInstant());
    }
}
