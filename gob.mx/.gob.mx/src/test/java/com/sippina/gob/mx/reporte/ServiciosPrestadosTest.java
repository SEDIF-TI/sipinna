package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.especial.BeneficiarioEdad;
import com.sippina.gob.mx.especial.EstrategiaEspecial;
import com.sippina.gob.mx.especial.RegistroEspecial;
import com.sippina.gob.mx.especial.Sexo;
import com.sippina.gob.mx.secretaria.Secretaria;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Informe trimestral: servicios prestados (= NNA beneficiados) por dependencia. */
class ServiciosPrestadosTest {

    @Test
    void unaDependenciaSinRegistrosApareceEnCero() {
        Secretaria museos = secretaria(1L, "Museos del Estado de Puebla");
        Secretaria issstep = secretaria(2L, "ISSSTEP del Estado de Puebla");

        ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(null, 2026, 2,
                List.of(museos, issstep), List.of(registro(issstep, 5, 4, 3)));

        assertThat(informe.dependencias()).extracting(ServiciosPrestadosResponse.Dependencia::nombre)
                .containsExactly("ISSSTEP del Estado de Puebla", "Museos del Estado de Puebla");
        assertThat(informe.dependencias().get(1).serviciosPrestados()).isZero();
    }

    @Test
    void sumaLosServiciosPorDependenciaMesYGrupo() {
        Secretaria issstep = secretaria(2L, "ISSSTEP");
        ServiciosPrestadosResponse informe = ServiciosPrestadosResponse.armar(null, 2026, 2, List.of(issstep),
                List.of(registro(issstep, 4, 10, 5), registro(issstep, 6, 1, 2)));

        ServiciosPrestadosResponse.Dependencia d = informe.dependencias().get(0);
        assertThat(d.serviciosPrestados()).isEqualTo(18);
        assertThat(informe.totalServicios()).isEqualTo(18);
        assertThat(d.registros()).isEqualTo(2);
        // trimestre 2 = abril, mayo y junio
        assertThat(d.porMes()).extracting(m -> m.mes()).containsExactly(4, 5, 6);
        assertThat(d.porMes()).extracting(m -> m.nna()).containsExactly(15L, 0L, 3L);
        // registro(): niñas de 3 años y adolescentes hombres de 15
        assertThat(d.porGrupoEdad().get(0).nna()).isEqualTo(11); // niñas 0-11
        assertThat(d.porGrupoEdad().get(3).nna()).isEqualTo(7);  // adolescentes hombres 12-17
        assertThat(d.actividades()).hasSize(2);
    }

    @Test
    void nombraElPeriodoDelInforme() {
        assertThat(ServiciosPrestadosResponse.periodo(2026, 4, 6)).isEqualTo("Abril - Junio 2026");
        assertThat(ServiciosPrestadosResponse.periodo(2026, 1, 12)).isEqualTo("Enero - Diciembre 2026");
    }

    private static Secretaria secretaria(Long id, String nombre) {
        Secretaria s = new Secretaria(nombre, null);
        s.setId(id);
        s.setParticipaEspecial(true);
        return s;
    }

    /** Un registro con "ninas" niñas de 3 años y "hombres" adolescentes de 15, en el mes dado. */
    private static RegistroEspecial registro(Secretaria s, int mes, int ninas, int hombres) {
        RegistroEspecial r = new RegistroEspecial();
        r.setId((long) (mes * 100 + ninas));
        r.setSecretaria(s);
        r.setMesReportado(mes);
        r.setNombreActividad("Actividad " + mes);
        r.setEstrategia(new EstrategiaEspecial("1.1.1.1", "Bienestar"));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.MUJER, 3, ninas));
        r.getBeneficiarios().add(new BeneficiarioEdad(Sexo.HOMBRE, 15, hombres));
        return r;
    }
}
