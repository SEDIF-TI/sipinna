package com.sippina.gob.mx.auth;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.correo.CorreoService;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class RecuperacionService {

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final TokenRecuperacionRepository tokenRecuperacionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoriaService;
    private final CorreoService correoService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Value("${app.recuperacion.minutos}")
    private long minutosValidez;

    @Value("${app.bienvenida.horas:48}")
    private long horasBienvenida;

    // Paso 1 del diagrama: "Ingresar correo" -> "Generar token" -> "Enviar enlace"
    @Transactional
    public void solicitar(String correo) {
        usuarioRepository.findByCorreo(correo)
                .filter(Usuario::isActivo)
                .ifPresent(usuario -> {
                    // Un enlace nuevo invalida los anteriores que no se usaron
                    tokenRecuperacionRepository.findByUsuarioIdAndUsadoFalse(usuario.getId())
                            .forEach(t -> t.setUsado(true));

                    String token = generarToken();
                    tokenRecuperacionRepository.save(new TokenRecuperacion(
                            usuario, hash(token), LocalDateTime.now().plusMinutes(minutosValidez)));

                    String enlace = frontendUrl + "/restablecer-password?token=" + token;
                    // Con SMTP en el .env se manda por correo; sin él, CorreoService lo escribe en el log
                    correoService.recuperacionPassword(usuario.getCorreo(), usuario.getUsername(), enlace, minutosValidez);

                    auditoriaService.registrar(usuario.getUsername(), "SOLICITUD_RECUPERACION", null);
                });
        // Si el correo no existe no hacemos nada, y la respuesta es la misma (no revelamos qué correos existen)
    }

    /**
     * Cuenta recién creada: genera un enlace de un solo uso (más largo que el de recuperación, porque
     * la persona quizá no lo abra en el momento) y manda el correo de bienvenida.
     * Usa la misma pantalla /restablecer-password del frontend.
     */
    @Transactional
    public void bienvenida(Usuario usuario) {
        String token = generarToken();
        tokenRecuperacionRepository.save(new TokenRecuperacion(
                usuario, hash(token), LocalDateTime.now().plusHours(horasBienvenida)));
        String enlace = frontendUrl + "/restablecer-password?token=" + token;
        String dependencia = usuario.getSecretaria() != null ? usuario.getSecretaria().getNombre() : null;
        correoService.bienvenida(usuario.getCorreo(), usuario.getUsername(), usuario.getRol().getNombre(),
                dependencia, enlace, horasBienvenida, frontendUrl);
    }

    // Paso 2 del diagrama: "¿Token válido y contraseña válida?" -> "Generar hash y actualizar" -> "Invalidar token"
    @Transactional
    public void restablecer(String token, String nuevaPassword) {
        TokenRecuperacion recuperacion = tokenRecuperacionRepository.findByTokenHash(hash(token))
                .filter(t -> !t.isUsado())
                .filter(t -> t.getExpiracion().isAfter(LocalDateTime.now()))
                .orElseThrow(TokenRecuperacionInvalidoException::new);

        Usuario usuario = recuperacion.getUsuario();
        // También cierra todas las sesiones abiertas: si alguien más conocía la contraseña, ya no entra
        usuario.cambiarPassword(passwordEncoder.encode(nuevaPassword));
        recuperacion.setUsado(true);

        auditoriaService.registrar(usuario.getUsername(), "PASSWORD_RESTABLECIDA", null);
    }

    // 32 bytes aleatorios en Base64 URL-safe (43 caracteres, se pueden poner en un enlace)
    private String generarToken() {
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    // SHA-256 en hexadecimal (64 caracteres)
    private String hash(String token) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha256.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}
