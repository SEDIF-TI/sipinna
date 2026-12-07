package com.sippina.gob.mx.security;

import com.sippina.gob.mx.repository.TokenRevocadoRepository;
import com.sippina.gob.mx.repository.UsuarioRepository;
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
                }
            }
        } catch (JwtException | UsernameNotFoundException e) {
            // Token alterado, caducado o de un usuario que ya no existe: queda sin autenticar
            SecurityContextHolder.clearContext();
        }

        // 6. Continúa hacia el controller (o hacia el 401, si no quedó autenticado)
        filterChain.doFilter(request, response);
    }

    private boolean emitidoAntesDelCambio(Claims claims, String username) {
        LocalDateTime cambio = usuarioRepository.passwordCambiadaEn(username);
        if (cambio == null || claims.getIssuedAt() == null) {
            return false;
        }
        return claims.getIssuedAt().toInstant().isBefore(cambio.atZone(ZoneId.systemDefault()).toInstant());
    }
}
