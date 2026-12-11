package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.EstrategiaEspecial;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.proespinna.RegistroProespinna;
import com.sippina.gob.mx.secretaria.Secretaria;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Informe de Acciones: servicios prestados (= NNA atendidos) por dependencia, para los dos programas. */
class ServiciosPrestadosTest {

    @Test
    void unaDependenciaSinRegistrosApareceEnCeroYEnElOrdenOficial() {
        Secretaria issstep = secretaria(2L, "ISSSTEP del Estado de Puebla");
        Secretaria museos = secretaria(1L, "Museos del Estado de Puebla");

        ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(Programa.ESPECIAL, null, 2026, 2,
                List.of(issstep, museos), List.of(ServiciosPrestadosResponse.de(especial(issstep, 5, 4, 3))));

        // En la plantilla oficial Museos va antes que ISSSTEP (no es orden alfabético)
        assertThat(informe.dependencias()).extracting(ServiciosPrestadosResponse.Dependencia::nombre)
                .containsExactly("Museos del Estado de Puebla", "ISSSTEP del Estado de Puebla");
        assertThat(informe.dependencias().get(0).serviciosPrestados()).isZero();
    }

    @Test
    void sumaLosServiciosPorDependenciaMesYGrupo() {
        Secretaria issstep = secretaria(2L, "ISSSTEP");
        ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(Programa.ESPECIAL, null, 2026, 2,
                List.of(issstep), List.of(ServiciosPrestadosResponse.de(especial(issstep, 4, 10, 5)),
                        ServiciosPrestadosResponse.de(especial(issstep, 6, 1, 2))));

        ServiciosPrestadosResponse.Dependencia d = informe.dependencias().get(0);
        assertThat(d.serviciosPrestados()).isEqualTo(18);
        assertThat(informe.totalServicios()).isEqualTo(18);
        assertThat(d.porMes()).extracting(m -> m.mes()).containsExactly(4, 5, 6);
        assertThat(d.porMes()).extracting(m -> m.nna()).containsExactly(15L, 0L, 3L);
        assertThat(d.porGrupoEdad().get(0).nna()).isEqualTo(11); // niñas 0-11
        assertThat(d.porGrupoEdad().get(3).nna()).isEqualTo(7);  // adolescentes hombres 12-17
        // La tabla del informe: estrategia, acción, cobertura y NNA por actividad
        ServiciosPrestadosResponse.Actividad a = d.actividades().get(0);
        assertThat(a.estrategia()).isEqualTo("1.1.1.1 Bienestar");
        assertThat(a.cobertura()).isEqualTo("Estatal");
        assertThat(a.nna()).isEqualTo(15);
    }

    @Test
    void proespinnaSumaSusRangosDeEdad() {
        Secretaria ssp = secretaria(3L, "Secretaría de Seguridad Pública del Estado de Puebla");
        RegistroProespinna r = new RegistroProespinna();
        r.setId(9L);
        r.setSecretaria(ssp);
        r.setMesReportado(1);
        r.setCobertura(Cobertura.ESTATAL);
        r.getBeneficiarios().setNinas6a8(6);
        r.getBeneficiarios().setNinos6a8(11);
        r.getBeneficiarios().setAdolescentesHombres15a17(2);

        ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(Programa.PROESPINNA, null, 2026, 1,
                List.of(ssp), List.of(ServiciosPrestadosResponse.de(r)));

        assertThat(informe.programa()).isEqualTo("PROESPINNA");
        assertThat(informe.totalServicios()).isEqualTo(19);
        assertThat(informe.dependencias().get(0).porGrupoEdad()).extracting(g -> g.nna()).containsExactly(6L, 0L, 11L, 2L);
    }

    @Test
    void nombraElPeriodoYUsaLaNotaTecnicaOficial() {
        assertThat(ServiciosPrestadosResponse.periodo(2026, 4, 6)).isEqualTo("Abril - Junio 2026");
        assertThat(ServiciosPrestadosResponse.periodo(2026, 1, 12)).isEqualTo("Enero - Diciembre 2026");
        String nota = ServiciosPrestadosResponse.notaTecnica(2026, 1, 3, false);
        assertThat(nota).contains("de enero a marzo 2026").contains("Informe Trimestral")
                .contains("acción de atención proporcionada o facilitada a una niña, niño o adolescente");
        assertThat(ServiciosPrestadosResponse.notaTecnica(2026, 1, 12, true)).contains("Informe Anual");
    }

    private static Secretaria secretaria(Long id, String nombre) {
        Secretaria s = new Secretaria(nombre, null);
        s.setId(id);
        s.setParticipaEspecial(true);
        s.setParticipaProespinna(true);
        return s;
    }

    /** Un registro del Especial con "ninas" niñas de 3 años y "hombres" adolescentes de 15. */
    private static RegistroEspecial especial(Secretaria s, int mes, int ninas, int hombres) {
        RegistroEspecial r = new RegistroEspecial();
        r.setId((long) (mes * 100 + ninas));
        r.setSecretaria(s);
        r.setMesReportado(mes);
        r.setNombreActividad("Actividad " + mes);
        r.setCobertura(Cobertura.ESTATAL);
        r.setEstrategia(new EstrategiaEspecial("1.1.1.1", "Bienestar"));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.MUJER, 3, ninas));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.HOMBRE, 15, hombres));
        return r;
    }
}
