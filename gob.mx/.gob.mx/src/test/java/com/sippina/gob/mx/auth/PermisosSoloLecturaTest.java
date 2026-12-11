package com.sippina.gob.mx.auth;

import com.sippina.gob.mx.auditoria.AuditoriaController;
import com.sippina.gob.mx.especial.RegistroEspecialController;
import com.sippina.gob.mx.especial.SeguimientoEspecialController;
import com.sippina.gob.mx.periodo.PeriodoController;
import com.sippina.gob.mx.proespinna.RegistroProespinnaController;
import com.sippina.gob.mx.proespinna.SeguimientoController;
import com.sippina.gob.mx.reporte.ReporteController;
import com.sippina.gob.mx.secretaria.SecretariaController;
import com.sippina.gob.mx.usuario.UsuarioController;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * El superadministrador (permiso SUPERVISAR) ve todo y no modifica nada.
 * Esta prueba revisa la anotación @PreAuthorize de cada endpoint:
 *  - ningún POST/PUT/PATCH/DELETE acepta SUPERVISAR;
 *  - las consultas (GET) de seguimiento, usuarios, secretarías, periodos y auditoría sí lo aceptan.
 */
class PermisosSoloLecturaTest {

    private static final List<Class<?>> CONTROLADORES = List.of(
            SeguimientoController.class, SeguimientoEspecialController.class,
            UsuarioController.class, SecretariaController.class, PeriodoController.class,
            AuditoriaController.class, RegistroProespinnaController.class,
            RegistroEspecialController.class, ReporteController.class);

    private static final List<Class<?>> SUPERVISABLES = List.of(
            SeguimientoController.class, SeguimientoEspecialController.class,
            UsuarioController.class, SecretariaController.class, PeriodoController.class,
            AuditoriaController.class);

    @Test
    void ningunaOperacionQueModificaAceptaAlSuperadministrador() {
        List<String> abiertas = new ArrayList<>();
        for (Class<?> c : CONTROLADORES) {
            for (Method m : endpoints(c)) {
                if (!esConsulta(m)) {
                    String regla = regla(c, m);
                    if (regla == null || regla.contains("SUPERVISAR")) {
                        abiertas.add(c.getSimpleName() + "." + m.getName() + " -> " + regla);
                    }
                }
            }
        }
        assertThat(abiertas).as("endpoints que modifican y aceptan SUPERVISAR o no tienen regla").isEmpty();
    }

    @Test
    void elSuperadministradorPuedeConsultarTodo() {
        List<String> cerradas = new ArrayList<>();
        for (Class<?> c : SUPERVISABLES) {
            for (Method m : endpoints(c)) {
                if (esConsulta(m) && !regla(c, m).contains("SUPERVISAR")) {
                    cerradas.add(c.getSimpleName() + "." + m.getName());
                }
            }
        }
        assertThat(cerradas).as("consultas que el superadministrador no puede ver").isEmpty();
    }

    @Test
    void elMenuMarcaSoloLecturaAlSuperadministrador() throws Exception {
        var auth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                "superadmin", null, List.of(
                new org.springframework.security.core.authority.SimpleGrantedAuthority("CONSULTAR"),
                new org.springframework.security.core.authority.SimpleGrantedAuthority("VER_REPORTES"),
                new org.springframework.security.core.authority.SimpleGrantedAuthority("SUPERVISAR")));

        var menu = new PanelController().menu(auth);

        @SuppressWarnings("unchecked")
        List<String> modulos = (List<String>) menu.get("modulos");
        assertThat(menu.get("soloLectura")).isEqualTo(true);
        assertThat(modulos)
                .contains("consulta", "seguimiento", "reportes", "usuarios", "periodos")
                .doesNotContain("captura");
    }

    private static List<Method> endpoints(Class<?> c) {
        List<Method> lista = new ArrayList<>();
        for (Method m : c.getDeclaredMethods()) {
            boolean mapeado = java.util.Arrays.stream(m.getAnnotations()).anyMatch(a ->
                    a.annotationType().isAnnotationPresent(RequestMapping.class) || a instanceof RequestMapping);
            if (mapeado) lista.add(m);
        }
        return lista;
    }

    private static boolean esConsulta(Method m) {
        return m.isAnnotationPresent(GetMapping.class);
    }

    /** La regla del método; si no tiene, la de la clase (así funciona Spring Security). */
    private static String regla(Class<?> c, Method m) {
        PreAuthorize p = m.getAnnotation(PreAuthorize.class);
        if (p == null) p = c.getAnnotation(PreAuthorize.class);
        return p == null ? null : p.value();
    }
}
