package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.EnvioRequest;
import com.sippina.gob.mx.comun.HistorialItem;
import com.sippina.gob.mx.comun.PaginaResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Captura del formato PROESPINNA por la secretaría del usuario. */
@RestController
@RequestMapping("/api/proespinna/registros")
@PreAuthorize("hasAuthority('CAPTURAR')")
public class RegistroProespinnaController {

    private final RegistroProespinnaService registroService;

    public RegistroProespinnaController(RegistroProespinnaService registroService) {
        this.registroService = registroService;
    }

    /**
     * Registros de mi secretaría, paginados.
     * Ej: ?page=0&size=10&sort=fechaCreacion,desc&periodoId=1&estatus=OBSERVADO&q=rally
     */
    @GetMapping
    public PaginaResponse<RegistroProespinnaResponse> misRegistros(
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) String estatus,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "fechaCreacion", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication auth) {
        return registroService.misRegistros(auth.getName(), periodoId, estatus, q, pageable);
    }

    @GetMapping("/{id}")
    public RegistroProespinnaResponse obtener(@PathVariable Long id, Authentication auth) {
        return registroService.obtener(id, auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RegistroProespinnaResponse crear(@Valid @RequestBody RegistroProespinnaRequest datos, Authentication auth) {
        return registroService.crear(datos, auth.getName());
    }

    @PutMapping("/{id}")
    public RegistroProespinnaResponse editar(@PathVariable Long id, @Valid @RequestBody RegistroProespinnaRequest datos, Authentication auth) {
        return registroService.editar(id, datos, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id, Authentication auth) {
        registroService.eliminar(id, auth.getName());
    }

    /** Historial de estatus (creado, enviado, observado, reenviado, aprobado). */
    @GetMapping("/{id}/historial")
    public List<HistorialItem> historial(@PathVariable Long id, Authentication auth) {
        return registroService.historial(id, auth.getName());
    }

    /** Envía un BORRADOR o reenvía un OBSERVADO ya corregido (con la respuesta opcional de la capturista). */
    @PostMapping("/{id}/enviar")
    public RegistroProespinnaResponse enviar(@PathVariable Long id,
                                           @Valid @RequestBody(required = false) EnvioRequest datos,
                                           Authentication auth) {
        return registroService.enviar(id, auth.getName(), datos);
    }
}
