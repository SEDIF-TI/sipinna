package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.catalogo.AccionPuntual;
import com.sippina.gob.mx.catalogo.Estrategia;
import com.sippina.gob.mx.catalogo.Municipio;
import com.sippina.gob.mx.comun.Cobertura;
import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.periodo.PeriodoCaptura;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.usuario.Usuario;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

/** Una fila del formato de seguimiento PROESPINNA, capturada por una secretaría. */
@Entity
@Table(name = "registros_proespinna")
@Getter @Setter @NoArgsConstructor
public class RegistroProespinna {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "secretaria_id", nullable = false)
    private Secretaria secretaria;

    @ManyToOne(optional = false)
    @JoinColumn(name = "periodo_id", nullable = false)
    private PeriodoCaptura periodo;

    // Las columnas sin "nullable = false" pueden ir vacías mientras el registro es BORRADOR;
    // al enviarlo, RegistroProespinnaService exige que estén completas.
    @ManyToOne
    @JoinColumn(name = "estrategia_id")
    private Estrategia estrategia;

    /** Texto legible de las dependencias asociadas (se arma solo; lo usan pantallas y reportes). */
    @Column(name = "dependencia_asociada", length = 255)
    private String dependenciaAsociada;

    /** Dependencias del catálogo que colaboraron (distintas a la responsable). */
    @ManyToMany
    @JoinTable(name = "registro_proespinna_asociada",
            joinColumns = @JoinColumn(name = "registro_id"),
            inverseJoinColumns = @JoinColumn(name = "secretaria_id"))
    private Set<Secretaria> asociadas = new HashSet<>();

    /** Organizaciones, empresas o municipios que no están en el catálogo ("Otros"). */
    @Column(name = "otras_asociadas", length = 255)
    private String otrasAsociadas;

    /** Acción puntual oficial elegida del catálogo. Nulo solo en registros anteriores al catálogo. */
    @ManyToOne
    @JoinColumn(name = "accion_puntual_id")
    private AccionPuntual accionPuntualCatalogo;

    /** Copia "clave + texto" de la acción al momento de guardar. */
    @Column(name = "accion_puntual", columnDefinition = "TEXT")
    private String accionPuntual;

    /** Jornadas, talleres, campañas, cursos, pláticas o foros realizados en el mes reportado. */
    @Column(name = "numero_actividades", nullable = false, columnDefinition = "integer default 1")
    private int numeroActividades = 1;

    /** Mes que se reporta (1 a 12); debe caer dentro del trimestre del periodo. */
    @Column(name = "mes_reportado")
    private Integer mesReportado;

    @Column(name = "nombre_actividad", nullable = false, length = 255)
    private String nombreActividad;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Enumerated(EnumType.STRING)
    @Column(length = 15)
    private Cobertura cobertura;

    @ManyToMany
    @JoinTable(name = "registro_proespinna_municipio",
            joinColumns = @JoinColumn(name = "registro_id"),
            inverseJoinColumns = @JoinColumn(name = "municipio_id"))
    private Set<Municipio> municipios = new HashSet<>();

    @Column(name = "fecha_inicio")
    private LocalDate fechaInicio;

    @Column(name = "fecha_conclusion")
    private LocalDate fechaConclusion;

    @Embedded
    private BeneficiariosProespinna beneficiarios = new BeneficiariosProespinna();

    /** Se guarda calculado para que los reportes sumen rápido. */
    @Column(name = "total_nna", nullable = false)
    private int totalNna;

    @Column(columnDefinition = "TEXT")
    private String comentarios;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private EstatusRegistro estatus = EstatusRegistro.BORRADOR;

    @ManyToOne(optional = false)
    @JoinColumn(name = "creado_por", nullable = false)
    private Usuario creadoPor;

    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    private LocalDateTime fechaCreacion;

    @Column(name = "fecha_actualizacion", nullable = false)
    private LocalDateTime fechaActualizacion;

    @Column(name = "fecha_envio")
    private LocalDateTime fechaEnvio;

    @PrePersist
    void alCrear() {
        fechaCreacion = LocalDateTime.now();
        fechaActualizacion = fechaCreacion;
    }

    @PreUpdate
    void alActualizar() {
        fechaActualizacion = LocalDateTime.now();
    }
}