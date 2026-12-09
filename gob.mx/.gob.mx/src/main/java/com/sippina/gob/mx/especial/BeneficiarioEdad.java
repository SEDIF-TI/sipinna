package com.sippina.gob.mx.especial;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Cuántas NNA de un sexo y una edad exacta (0 a 17) atendió un registro del Programa Especial.
 * En vez de 36 columnas, cada combinación es una fila de la tabla registro_especial_beneficiario
 * (solo se guardan las que tienen al menos 1): es más relacional y se suma fácil con GROUP BY.
 */
@Embeddable
@Getter @Setter @NoArgsConstructor
public class BeneficiarioEdad {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 6)
    private Sexo sexo;

    @Column(nullable = false)
    private int edad;

    @Column(nullable = false)
    private int cantidad;

    public BeneficiarioEdad(Sexo sexo, int edad, int cantidad) {
        this.sexo = sexo;
        this.edad = edad;
        this.cantidad = cantidad;
    }
}
