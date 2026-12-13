package com.sippina.gob.mx.auth;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.usuario.Rol;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Renovar la sesión y el cambio de contraseña obligatorio del primer ingreso. */
class RenovarSesionYPrimerIngresoTest {

    private final String secretoPrueba = Base64.getEncoder().encodeToString(
            "clave-de-prueba-de-64-bytes-solo-para-tests-no-usar-en-produccion".getBytes(StandardCharsets.UTF_8));
    private final JwtService jwtService = new JwtService(secretoPrueba, 60);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final TokenRevocadoRepository revocados = mock(TokenRevocadoRepository.class);
    private final AuthService authService = new AuthService(mock(AuthenticationManager.class), usuarios, revocados,
            jwtService, mock(AuditoriaService.class), mock(PasswordEncoder.class));

    private Usuario usuario() {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setUsername("enlace.sep");
        u.setRol(new Rol(Rol.USUARIO));
        when(usuarios.findByCorreoOrUsername("enlace.sep", "enlace.sep")).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void renovarEntregaUnTokenNuevoYRevocaElAnterior() {
        Usuario u = usuario();
        String anterior = jwtService.generarToken(u);

        LoginResponse r = authService.renovar(anterior);

        assertThat(r.token()).isNotEqualTo(anterior);
        assertThat(jwtService.validarYLeer(r.token()).getId())
                .isNotEqualTo(jwtService.validarYLeer(anterior).getId());
        assertThat(r.expiraEnSegundos()).isEqualTo(3600);
        verify(revocados).save(any(TokenRevocado.class)); // el anterior queda en la lista negra
    }

    @Test
    void unUsuarioNuevoDebeCambiarSuContrasenaYDejaDeDeberloAlCambiarla() {
        Usuario u = usuario();
        u.setDebeCambiarPassword(true); // así lo deja UsuarioService al crearlo

        assertThat(authService.renovar(jwtService.generarToken(u)).debeCambiarPassword()).isTrue();

        u.cambiarPassword("hash-nuevo");
        assertThat(u.isDebeCambiarPassword()).isFalse();
    }

    @Test
    void losUsuariosQueYaExistianNoEstanObligados() {
        assertThat(new Usuario().isDebeCambiarPassword()).isFalse();
    }
}
