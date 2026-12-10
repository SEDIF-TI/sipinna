package com.sippina.gob.mx.usuario;

import com.sippina.gob.mx.auditoria.AuditoriaService;
import com.sippina.gob.mx.auth.RecuperacionService;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.secretaria.SecretariaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Reglas del alta y baja de usuarios que hace el administrador. */
class UsuarioServiceTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final RolRepository roles = mock(RolRepository.class);
    private final SecretariaRepository secretarias = mock(SecretariaRepository.class);
    private final RecuperacionService recuperacion = mock(RecuperacionService.class);
    private UsuarioService servicio;

    private final Rol admin = new Rol(Rol.ADMINISTRADOR);
    private final Rol capturista = new Rol(Rol.USUARIO);

    @BeforeEach
    void preparar() {
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(any())).thenReturn("hash");
        when(roles.findAll()).thenReturn(List.of(admin, capturista));
        when(usuarios.findAll()).thenReturn(List.of());
        when(usuarios.save(any())).thenAnswer(i -> {
            Usuario u = i.getArgument(0);
            u.setId(10L);
            return u;
        });
        servicio = new UsuarioService(usuarios, roles, secretarias, encoder, mock(AuditoriaService.class), recuperacion);
    }

    @Test
    void crearCapturistaMandaBienvenidaYDiceSusProgramas() {
        Secretaria s = secretaria(true, false);
        when(secretarias.findById(5L)).thenReturn(Optional.of(s));

        UsuarioResponse r = servicio.crear(
                new UsuarioCrearRequest("ana", "Ana@Puebla.gob.mx", "Temporal123", "USUARIO", 5L), "admin");

        assertThat(r.correo()).isEqualTo("ana@puebla.gob.mx");
        assertThat(r.programas()).containsExactly("PROESPINNA");
        verify(recuperacion).bienvenida(any(Usuario.class));
    }

    @Test
    void unaSecretariaSinProgramasNoPuedeTenerCapturista() {
        when(secretarias.findById(5L)).thenReturn(Optional.of(secretaria(false, false)));

        assertThatThrownBy(() -> servicio.crear(
                new UsuarioCrearRequest("ana", "ana@x.mx", "Temporal123", "USUARIO", 5L), "admin"))
                .isInstanceOf(NegocioException.class)
                .hasMessageContaining("no participa");
        verify(recuperacion, never()).bienvenida(any());
    }

    @Test
    void elAdministradorNoLlevaSecretaria() {
        UsuarioResponse r = servicio.crear(
                new UsuarioCrearRequest("jefa", "jefa@x.mx", "Temporal123", "ADMINISTRADOR", 5L), "admin");

        assertThat(r.secretariaId()).isNull();
        assertThat(r.programas()).isEmpty();
    }

    @Test
    void noSePuedeDesactivarAlUltimoAdministrador() {
        Usuario otro = usuario(2L, "otra", admin);
        when(usuarios.findById(2L)).thenReturn(Optional.of(otro));
        when(usuarios.countByRol_NombreAndActivoTrue(Rol.ADMINISTRADOR)).thenReturn(1L);

        assertThatThrownBy(() -> servicio.cambiarEstado(2L, false, "admin"))
                .hasMessageContaining("al menos un administrador");
    }

    @Test
    void conDosAdministradoresSiSePuedeDesactivarUno() {
        Usuario otro = usuario(2L, "otra", admin);
        when(usuarios.findById(2L)).thenReturn(Optional.of(otro));
        when(usuarios.countByRol_NombreAndActivoTrue(Rol.ADMINISTRADOR)).thenReturn(2L);

        assertThat(servicio.cambiarEstado(2L, false, "admin").activo()).isFalse();
    }

    private static Secretaria secretaria(boolean proespinna, boolean especial) {
        Secretaria s = new Secretaria("Secretaría X", "SX");
        s.setId(5L);
        s.setParticipaProespinna(proespinna);
        s.setParticipaEspecial(especial);
        return s;
    }

    private static Usuario usuario(Long id, String username, Rol rol) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setUsername(username);
        u.setCorreo(username + "@x.mx");
        u.setRol(rol);
        u.setActivo(true);
        return u;
    }
}
