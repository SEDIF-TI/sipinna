package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.catalogo.AccionPuntual;
import com.sippina.gob.mx.catalogo.Estrategia;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.NegocioException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

/** Un borrador puede estar a medias; para ENVIARLO tiene que estar completo. */
class BorradorProespinnaTest {

    @Test
    void unBorradorConSoloElNombreNoSePuedeEnviarYDiceTodoLoQueFalta() {
        RegistroProespinna r = new RegistroProespinna();
        r.setNombreActividad("Taller de lectura en primarias");

        assertThatThrownBy(() -> RegistroProespinnaService.validarCompleto(r))
                .isInstanceOfSatisfying(NegocioException.class, e -> {
                    assertThat(e.getMessage()).isEqualTo("Completa el registro antes de enviarlo");
                    assertThat(e.getDetalles()).containsOnlyKeys("mesReportado", "estrategiaId", "accionPuntualId",
                            "descripcion", "cobertura", "fechaInicio", "fechaConclusion", "beneficiarios");
                });
    }

    @Test
    void coberturaMunicipalSinMunicipiosTambienFalta() {
        RegistroProespinna r = completo();
        r.setCobertura(Cobertura.MUNICIPAL);

        assertThatThrownBy(() -> RegistroProespinnaService.validarCompleto(r))
                .isInstanceOfSatisfying(NegocioException.class, e -> {
                    assertThat(e.getDetalles()).containsOnlyKeys("municipioIds");
                });
    }

    @Test
    void unRegistroCompletoSiSePuedeEnviar() {
        assertThatCode(() -> RegistroProespinnaService.validarCompleto(completo())).doesNotThrowAnyException();
    }

    private static RegistroProespinna completo() {
        RegistroProespinna r = new RegistroProespinna();
        r.setNombreActividad("Taller de lectura en primarias");
        r.setMesReportado(4);
        r.setEstrategia(mock(Estrategia.class));
        r.setAccionPuntualCatalogo(mock(AccionPuntual.class));
        r.setDescripcion("Lectura en voz alta");
        r.setCobertura(Cobertura.ESTATAL);
        r.setFechaInicio(LocalDate.of(2026, 4, 1));
        r.setFechaConclusion(LocalDate.of(2026, 4, 30));
        r.setTotalNna(25);
        return r;
    }
}
