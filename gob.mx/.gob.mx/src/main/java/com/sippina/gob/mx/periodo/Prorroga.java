package com.sippina.gob.mx.periodo;

import com.sippina.gob.mx.secretaria.Secretaria;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Permiso para seguir capturando un trimestre ya cerrado, hasta fechaLimite.
 * secretaria == null significa que la prórroga aplica a TODAS las secretarías.
 */
@Entity
@Table(name = "prorrogas")
@Getter @Setter @NoArgsConstructor
public class Prorroga {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "periodo_id")
    private PeriodoCaptura periodo;

    @ManyToOne
    @JoinColumn(name = "secretaria_id")
    private Secretaria secretaria;

    @Column(name = "fecha_limite", nullable = false)
    private LocalDate fechaLimite;

    @Column(name = "creado_por", nullable = false, length = 150)
    private String creadoPor;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;
}
