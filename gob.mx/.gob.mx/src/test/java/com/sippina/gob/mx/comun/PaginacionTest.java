package com.sippina.gob.mx.comun;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Reglas comunes de todos los listados paginados. */
class PaginacionTest {

    private static final Set<String> PERMITIDOS = Set.of("username", "fechaCreacion");

    @Test
    void recortaElTamanoAlMaximo() {
        Pageable p = Paginacion.validar(PageRequest.of(0, 500), PERMITIDOS);
        assertThat(p.getPageSize()).isEqualTo(Paginacion.MAXIMO_POR_PAGINA);
    }

    @Test
    void respetaUnTamanoNormal() {
        assertThat(Paginacion.validar(PageRequest.of(2, 10), PERMITIDOS).getPageSize()).isEqualTo(10);
    }

    @Test
    void rechazaOrdenarPorUnCampoNoPermitido() {
        Pageable pedido = PageRequest.of(0, 10, Sort.by("password"));
        assertThatThrownBy(() -> Paginacion.validar(pedido, PERMITIDOS))
                .isInstanceOf(NegocioException.class)
                .hasMessageContaining("password");
    }

    @Test
    void agregaElIdComoDesempate() {
        Pageable p = Paginacion.validar(PageRequest.of(0, 10, Sort.by("username")), PERMITIDOS);
        assertThat(p.getSort().getOrderFor("username")).isNotNull();
        assertThat(p.getSort().getOrderFor("id")).isNotNull();
    }

    @Test
    void noDuplicaElIdSiYaViene() {
        Pageable p = Paginacion.validar(PageRequest.of(0, 10, Sort.by(Sort.Direction.ASC, "id")),
                Set.of("id"));
        assertThat(p.getSort().stream().filter(o -> o.getProperty().equals("id")).count()).isEqualTo(1);
        assertThat(p.getSort().getOrderFor("id").isAscending()).isTrue();
    }

    @Test
    void escapaLosComodinesDelLike() {
        // Si alguien busca "50%" no debe encontrar todos los registros: el % se escapa
        assertThat(Paginacion.patronContiene("  50%_Ab ")).isEqualTo("%50\\%\\_ab%");
    }

    @Test
    void tieneTextoIgnoraVaciosYEspacios() {
        assertThat(Paginacion.tieneTexto(null)).isFalse();
        assertThat(Paginacion.tieneTexto("   ")).isFalse();
        assertThat(Paginacion.tieneTexto("a")).isTrue();
    }
}
