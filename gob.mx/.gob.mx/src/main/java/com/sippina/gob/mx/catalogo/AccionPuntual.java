package com.sippina.gob.mx.catalogo;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Acción puntual oficial del PROESPINNA (1.1.1 … 4.6.6), siempre dentro de una estrategia. */
@Entity
@Table(name = "acciones_puntuales")
@Getter @Setter @NoArgsConstructor
public class AccionPuntual {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String clave;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    @ManyToOne(optional = false)
    @JoinColumn(name = "estrategia_id", nullable = false)
    private Estrategia estrategia;

    @Column(nullable = false)
    private boolean activo = true;

    public AccionPuntual(String clave, String descripcion, Estrategia estrategia) {
        this.clave = clave;
        this.descripcion = descripcion;
        this.estrategia = estrategia;
    }
}
