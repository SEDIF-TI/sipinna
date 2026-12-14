package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.NegocioException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

/** Programa Especial: un borrador puede estar a medias; para ENVIARLO tiene que estar completo. */
class BorradorEspecialTest {

    @Test
    void unBorradorConSoloElNombreNoSePuedeEnviarYDiceTodoLoQueFalta() {
        RegistroEspecial r = new RegistroEspecial();
        r.setNombreActividad("Feria de derechos");

        assertThatThrownBy(() -> RegistroEspecialService.validarCompleto(r))
                .isInstanceOfSatisfying(NegocioException.class, e -> {
                    assertThat(e.getDetalles()).containsOnlyKeys("mesReportado", "estrategiaId", "lineaAccionId",
                            "descripcion", "cobertura", "poblacionObjetivo", "poblacionAtendida",
                            "fechaInicio", "fechaConclusion", "beneficiarios");
                });
    }

    @Test
    void unRegistroCompletoSiSePuedeEnviar() {
        RegistroEspecial r = new RegistroEspecial();
        r.setNombreActividad("Feria de derechos");
        r.setMesReportado(5);
        r.setEstrategia(mock(EstrategiaEspecial.class));
        r.setLineaAccionCatalogo(mock(LineaAccionEspecial.class));
        r.setDescripcion("Feria en la plaza principal");
        r.setCobertura(Cobertura.ESTATAL);
        r.setPoblacionObjetivo("NNA de 6 a 12 años");
        r.setPoblacionAtendida(120L);
        r.setFechaInicio(LocalDate.of(2026, 5, 10));
        r.setFechaConclusion(LocalDate.of(2026, 5, 10));
        r.setTotalNna(120);

        assertThatCode(() -> RegistroEspecialService.validarCompleto(r)).doesNotThrowAnyException();
    }
}
