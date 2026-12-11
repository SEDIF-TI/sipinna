package com.sippina.gob.mx.comun;

import com.sippina.gob.mx.secretaria.Secretaria;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Cada dependencia solo captura en los programas de su lista oficial. */
class ProgramaTest {

    @Test
    void leeElProgramaSinImportarMayusculas() {
        assertThat(Programa.de("especial")).isEqualTo(Programa.ESPECIAL);
        assertThat(Programa.de(" PROESPINNA ")).isEqualTo(Programa.PROESPINNA);
        assertThat(Programa.de(null)).isNull();
        assertThatThrownBy(() -> Programa.de("otro")).isInstanceOf(NegocioException.class);
    }

    @Test
    void unaDependenciaParticipaSoloEnSusProgramas() {
        Secretaria museos = new Secretaria("Museos del Estado de Puebla", "MP");
        museos.setParticipaEspecial(true);

        assertThat(museos.participaEn(Programa.ESPECIAL)).isTrue();
        assertThat(museos.participaEn(Programa.PROESPINNA)).isFalse();
    }
}
