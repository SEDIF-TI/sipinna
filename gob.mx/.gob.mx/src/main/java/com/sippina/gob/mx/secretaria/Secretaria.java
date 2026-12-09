package com.sippina.gob.mx.secretaria;

import com.sippina.gob.mx.comun.Programa;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "secretarias")
@Getter @Setter @NoArgsConstructor
public class Secretaria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String nombre;

    @Column(length = 20)
    private String siglas;

    @Column(nullable = false)
    private boolean activo = true;

    /** Aparece en la lista de dependencias del formato PROESPINNA 2026. */
    @Column(name = "participa_proespinna", nullable = false)
    private boolean participaProespinna;

    /** Aparece en la lista de instancias del formato del Programa Especial 2026. */
    @Column(name = "participa_especial", nullable = false)
    private boolean participaEspecial;

    public Secretaria(String nombre, String siglas) {
        this.nombre = nombre;
        this.siglas = siglas;
    }

    public boolean participaEn(Programa programa) {
        return programa == Programa.PROESPINNA ? participaProespinna : participaEspecial;
    }
}