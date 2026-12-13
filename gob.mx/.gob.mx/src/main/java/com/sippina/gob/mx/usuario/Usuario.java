package com.sippina.gob.mx.usuario;

import com.sippina.gob.mx.secretaria.Secretaria;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Entity
@Table(name = "usuarios")
@Getter @Setter @NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 150)
    private String correo;

    @Column(nullable = false)
    private String password;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "rol_id", nullable = false)
    private Rol rol;

    @OneToOne
    @JoinColumn(name = "secretaria_id", unique = true)
    private Secretaria secretaria;

    @Column(nullable = false)
    private boolean activo = true;

    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    private LocalDateTime fechaCreacion;

    @Column(name = "ultimo_acceso")
    private LocalDateTime ultimoAcceso;

    /**
     * Último cambio de contraseña. Todo token emitido ANTES de este momento deja de servir
     * (así un cambio de contraseña cierra las sesiones abiertas en otros equipos).
     * Nulo = nunca la ha cambiado.
     */
    @Column(name = "password_cambiada_en")
    private LocalDateTime passwordCambiadaEn;

    /**
     * true = la contraseña la puso el administrador y el usuario debe cambiarla en su primer ingreso.
     * Mientras siga en true, el backend solo le deja ver su perfil, cambiar la contraseña o cerrar sesión.
     */
    @Column(name = "debe_cambiar_password", nullable = false)
    private boolean debeCambiarPassword;

    /**
     * Única forma correcta de cambiar la contraseña: guarda el hash nuevo y marca el momento.
     * Se trunca a segundos porque el "iat" del JWT también va en segundos; así el token nuevo
     * que se emite en el mismo segundo sigue siendo válido.
     */
    public void cambiarPassword(String hashNuevo) {
        this.password = hashNuevo;
        this.passwordCambiadaEn = LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS);
        this.debeCambiarPassword = false; // ya eligió su propia contraseña
    }

    @PrePersist
    void alCrear() {
        this.fechaCreacion = LocalDateTime.now();
    }
}