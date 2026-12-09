package com.sippina.gob.mx.especial;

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
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Una fila del formato de seguimiento del Programa Especial NNA, capturada por una instancia responsable. */
@Entity
@Table(name = "registros_especial")
@Getter @Setter @NoArgsConstructor
public class RegistroEspecial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Instancia responsable (sale del usuario que captura). */
    @ManyToOne(optional = false)
    @JoinColumn(name = "secretaria_id", nullable = false)
    private Secretaria secretaria;

    @ManyToOne(optional = false)
    @JoinColumn(name = "periodo_id", nullable = false)
    private PeriodoCaptura periodo;

    @Column(name = "mes_reportado", nullable = false)
    private int mesReportado;

    @ManyToOne(optional = false)
    @JoinColumn(name = "estrategia_id", nullable = false)
    private EstrategiaEspecial estrategia;

    @ManyToOne(optional = false)
    @JoinColumn(name = "linea_accion_id", nullable = false)
    private LineaAccionEspecial lineaAccionCatalogo;

    /** Copia "clave + texto" de la línea de acción al guardar (el reporte muestra lo que se capturó). */
    @Column(name = "linea_accion", nullable = false, columnDefinition = "TEXT")
    private String lineaAccion;

    @ManyToMany
    @JoinTable(name = "registro_especial_asociada",
            joinColumns = @JoinColumn(name = "registro_id"),
            inverseJoinColumns = @JoinColumn(name = "secretaria_id"))
    private Set<Secretaria> asociadas = new HashSet<>();

    @Column(name = "otras_asociadas", length = 255)
    private String otrasAsociadas;

    @Column(name = "dependencia_asociada", length = 255)
    private String dependenciaAsociada;

    @Column(name = "nombre_actividad", nullable = false, length = 255)
    private String nombreActividad;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private Cobertura cobertura;

    @ManyToMany
    @JoinTable(name = "registro_especial_municipio",
            joinColumns = @JoinColumn(name = "registro_id"),
            inverseJoinColumns = @JoinColumn(name = "municipio_id"))
    private Set<Municipio> municipios = new HashSet<>();

    /** Descripción de la población a la que va dirigido (texto). */
    @Column(name = "poblacion_objetivo", nullable = false, length = 500)
    private String poblacionObjetivo;

    /** Población que podría o debería atenderse. Nulo = "No disponible". */
    @Column(name = "poblacion_potencial")
    private Long poblacionPotencial;

    /** Población que efectivamente se atendió. */
    @Column(name = "poblacion_atendida", nullable = false)
    private long poblacionAtendida;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_conclusion", nullable = false)
    private LocalDate fechaConclusion;

    /** Una fila por sexo y edad con al menos 1 beneficiario. Se borra junto con el registro. */
    @ElementCollection
    @CollectionTable(name = "registro_especial_beneficiario", joinColumns = @JoinColumn(name = "registro_id"))
    private List<BeneficiarioEdad> beneficiarios = new ArrayList<>();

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
