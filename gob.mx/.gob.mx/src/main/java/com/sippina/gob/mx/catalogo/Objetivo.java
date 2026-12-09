package com.sippina.gob.mx.catalogo;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Objetivo prioritario del PROESPINNA: 1 Supervivencia, 2 Desarrollo, 3 Protección, 4 Participación. */
@Entity
@Table(name = "objetivos", uniqueConstraints = @UniqueConstraint(columnNames = {"programa", "clave"}))
@Getter @Setter @NoArgsConstructor
public class Objetivo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String programa;

    @Column(nullable = false, length = 10)
    private String clave;

    @Column(nullable = false, length = 50)
    private String nombre;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    public Objetivo(String programa, String clave, String nombre, String descripcion) {
        this.programa = programa;
        this.clave = clave;
        this.nombre = nombre;
        this.descripcion = descripcion;
    }
}
