package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.UltimaObservacion;
import com.sippina.gob.mx.especial.HistorialEspecial;
import com.sippina.gob.mx.especial.HistorialEspecialRepository;
import com.sippina.gob.mx.especial.HistorialEspecialService;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.usuario.Usuario;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** La lista de registros dice qué administrador hizo la última observación, aun después de corregirla. */
class ObservadoPorTest {

    @Test
    void proespinnaDevuelveQuienObservoYCuando() {
        RegistroProespinna r = new RegistroProespinna();
        r.setId(7L);
        r.setEstatus(EstatusRegistro.ENVIADO); // ya corregido y reenviado
        HistorialRegistroRepository repo = mock(HistorialRegistroRepository.class);
        HistorialRegistro h = new HistorialRegistro(r, EstatusRegistro.ENVIADO, EstatusRegistro.OBSERVADO,
                "Falta la evidencia", usuario("admin"));
        when(repo.findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(7L, EstatusRegistro.OBSERVADO))
                .thenReturn(Optional.of(h));

        UltimaObservacion obs = new HistorialRegistroService(repo).ultimaObservacion(r);

        assertThat(obs.usuario()).isEqualTo("admin");
        assertThat(obs.comentario()).isEqualTo("Falta la evidencia");
        assertThat(obs.fecha()).isEqualTo(h.getFecha());
    }

    @Test
    void sinObservacionesNoHayDatos() {
        RegistroProespinna r = new RegistroProespinna();
        r.setId(8L);
        HistorialRegistroRepository repo = mock(HistorialRegistroRepository.class);
        when(repo.findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(8L, EstatusRegistro.OBSERVADO))
                .thenReturn(Optional.empty());

        assertThat(new HistorialRegistroService(repo).ultimaObservacion(r)).isNull();
    }

    @Test
    void especialDevuelveQuienObservo() {
        RegistroEspecial r = new RegistroEspecial();
        r.setId(3L);
        HistorialEspecialRepository repo = mock(HistorialEspecialRepository.class);
        when(repo.findFirstByRegistroIdAndEstatusNuevoOrderByFechaDescIdDesc(3L, EstatusRegistro.OBSERVADO))
                .thenReturn(Optional.of(new HistorialEspecial(r, EstatusRegistro.ENVIADO, EstatusRegistro.OBSERVADO,
                        "Revisa la población", usuario("superadmin"))));

        assertThat(new HistorialEspecialService(repo).ultimaObservacion(r).usuario()).isEqualTo("superadmin");
    }

    private static Usuario usuario(String username) {
        Usuario u = new Usuario();
        u.setUsername(username);
        return u;
    }
}
