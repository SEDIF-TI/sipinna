package com.sippina.gob.mx.especial;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Estrategia del Programa Especial de Protección de NNA (claves 1.1.1.1, 1.1.1.2, 1.1.1.3). */
@Entity
@Table(name = "estrategias_especial")
@Getter @Setter @NoArgsConstructor
public class EstrategiaEspecial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String clave;

    @Column(nullable = false, length = 255)
    private String nombre;

    @Column(nullable = false)
    private boolean activo = true;

    public EstrategiaEspecial(String clave, String nombre) {
        this.clave = clave;
        this.nombre = nombre;
    }
}
