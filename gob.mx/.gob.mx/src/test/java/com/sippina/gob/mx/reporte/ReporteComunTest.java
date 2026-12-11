package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Reglas compartidas por los reportes de PROESPINNA y del Programa Especial. */
class ReporteComunTest {

    @Test
    void elAlcancePorDefectoEsAprobados() {
        assertThat(ReporteComun.normalizarAlcance(null)).isEqualTo("aprobados");
        assertThat(ReporteComun.normalizarAlcance("  Enviados ")).isEqualTo("enviados");
    }

    @Test
    void aprobadosCuentaSoloAprobados() {
        assertThat(ReporteComun.estatus("aprobados")).containsExactly(EstatusRegistro.APROBADO);
    }

    @Test
    void enviadosIncluyeTodoMenosBorradores() {
        assertThat(ReporteComun.estatus("enviados"))
                .contains(EstatusRegistro.ENVIADO, EstatusRegistro.EN_REVISION,
                        EstatusRegistro.OBSERVADO, EstatusRegistro.APROBADO)
                .doesNotContain(EstatusRegistro.BORRADOR);
    }

    @Test
    void unAlcanceDesconocidoEsError400() {
        assertThatThrownBy(() -> ReporteComun.estatus("todos"))
                .isInstanceOf(NegocioException.class)
                .satisfies(e -> assertThat(((NegocioException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void soloAceptaTrimestresDel1Al4() {
        ReporteComun.validarTrimestre(null);
        for (int t = 1; t <= 4; t++) {
            ReporteComun.validarTrimestre(t);
        }
        assertThatThrownBy(() -> ReporteComun.validarTrimestre(0)).isInstanceOf(NegocioException.class);
        assertThatThrownBy(() -> ReporteComun.validarTrimestre(5)).isInstanceOf(NegocioException.class);
    }

    @Test
    void conVerReportesSeRespetaLaSecretariaPedida() {
        ReporteComun comun = new ReporteComun(mock(UsuarioRepository.class));
        assertThat(comun.secretariaPermitida("ejecutiva", true, 99L)).isEqualTo(99L);
        assertThat(comun.secretariaPermitida("ejecutiva", true, null)).isNull();
    }

    @Test
    void unCapturistaSiempreVeSoloSuSecretaria() {
        UsuarioRepository repo = mock(UsuarioRepository.class);
        Secretaria propia = new Secretaria("Secretaría de Salud", "SS");
        propia.setId(7L);
        Usuario capturista = new Usuario();
        capturista.setUsername("capturista");
        capturista.setSecretaria(propia);
        when(repo.findByCorreoOrUsername("capturista", "capturista")).thenReturn(Optional.of(capturista));

        // Pide la 99, pero recibe la suya (7)
        assertThat(new ReporteComun(repo).secretariaPermitida("capturista", false, 99L)).isEqualTo(7L);
    }

    @Test
    void unCapturistaSinSecretariaEsError() {
        UsuarioRepository repo = mock(UsuarioRepository.class);
        Usuario sinSecretaria = new Usuario();
        sinSecretaria.setUsername("x");
        when(repo.findByCorreoOrUsername("x", "x")).thenReturn(Optional.of(sinSecretaria));

        assertThatThrownBy(() -> new ReporteComun(repo).secretariaPermitida("x", false, null))
                .isInstanceOf(NegocioException.class);
    }
}
