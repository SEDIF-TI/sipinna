package com.sippina.gob.mx.especial;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Línea de acción del Programa Especial (ej. 1.1.1.1.6), hija de una estrategia. */
@Entity
@Table(name = "lineas_accion_especial")
@Getter @Setter @NoArgsConstructor
public class LineaAccionEspecial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String clave;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    /** Siglas de quién la ejecuta, tal como vienen en el formato (ej. "SDyJ y SEDIF"). */
    @Column(length = 60)
    private String responsables;

    @ManyToOne(optional = false)
    @JoinColumn(name = "estrategia_id", nullable = false)
    private EstrategiaEspecial estrategia;

    @Column(nullable = false)
    private boolean activo = true;
}
