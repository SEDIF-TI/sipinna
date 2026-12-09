package com.sippina.gob.mx.reporte;

import com.sippina.gob.mx.comun.EstatusRegistro;
import com.sippina.gob.mx.comun.NegocioException;
import com.sippina.gob.mx.secretaria.Secretaria;
import com.sippina.gob.mx.usuario.Usuario;
import com.sippina.gob.mx.usuario.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Reglas compartidas por los reportes de PROESPINNA y del Programa Especial:
 * qué significa cada "alcance", qué trimestres son válidos y a qué secretaría se limita
 * a un usuario sin VER_REPORTES. Así ambos reportes se comportan exactamente igual.
 */
@Component
class ReporteComun {

    static final List<EstatusRegistro> SOLO_APROBADOS = List.of(EstatusRegistro.APROBADO);
    static final List<EstatusRegistro> TODOS_LOS_ENVIADOS = List.of(
            EstatusRegistro.ENVIADO, EstatusRegistro.EN_REVISION, EstatusRegistro.OBSERVADO, EstatusRegistro.APROBADO);

    private final UsuarioRepository usuarioRepository;

    ReporteComun(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    /** "aprobados" (por defecto) o "enviados", sin importar mayúsculas ni espacios. */
    static String normalizarAlcance(String alcance) {
        return alcance == null ? "aprobados" : alcance.trim().toLowerCase(Locale.ROOT);
    }

    static List<EstatusRegistro> estatus(String alcanceNormalizado) {
        return switch (alcanceNormalizado) {
            case "aprobados" -> SOLO_APROBADOS;
            case "enviados" -> TODOS_LOS_ENVIADOS;
            default -> throw NegocioException.invalido("Alcance no válido: usa 'aprobados' o 'enviados'");
        };
    }

    static void validarTrimestre(Integer trimestre) {
        if (trimestre != null && (trimestre < 1 || trimestre > 4)) {
            throw NegocioException.invalido("El trimestre debe ser de 1 a 4");
        }
    }

    /** Con VER_REPORTES se respeta el filtro pedido; sin él, siempre la secretaría propia. */
    Long secretariaPermitida(String username, boolean global, Long secretariaId) {
        return global ? secretariaId : secretariaPropia(username).getId();
    }

    Secretaria secretariaPropia(String username) {
        Usuario u = usuarioRepository.findByCorreoOrUsername(username, username)
                .orElseThrow(() -> NegocioException.noEncontrado("Usuario no encontrado"));
        if (u.getSecretaria() == null) {
            throw NegocioException.invalido("Tu cuenta no tiene una secretaría asignada");
        }
        return u.getSecretaria();
    }

    /** SUM() de una tabla sin filas regresa null: aquí se vuelve 0. */
    static long n(Object valor) {
        return valor == null ? 0 : ((Number) valor).longValue();
    }
}
