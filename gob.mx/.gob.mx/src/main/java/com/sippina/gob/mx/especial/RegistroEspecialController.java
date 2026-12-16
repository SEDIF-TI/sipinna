package com.sippina.gob.mx.especial;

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

/** Captura del Programa Especial NNA por la instancia responsable (misma lógica que PROESPINNA). */
@RestController
@RequestMapping("/api/especial/registros")
@PreAuthorize("hasAuthority('CAPTURAR')")
public class RegistroEspecialController {

    private final RegistroEspecialService registroService;

    public RegistroEspecialController(RegistroEspecialService registroService) {
        this.registroService = registroService;
    }

    /** Ej: ?page=0&size=10&sort=fechaCreacion,desc&periodoId=1&estatus=OBSERVADO&estrategiaId=2&q=consulta */
    @GetMapping
    public PaginaResponse<RegistroEspecialResponse> misRegistros(
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) String estatus,
            @RequestParam(required = false) Long estrategiaId,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "fechaCreacion", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication auth) {
        return registroService.misRegistros(auth.getName(), periodoId, estatus, estrategiaId, q, pageable);
    }

    @GetMapping("/{id}")
    public RegistroEspecialResponse obtener(@PathVariable Long id, Authentication auth) {
        return registroService.obtener(id, auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RegistroEspecialResponse crear(@Valid @RequestBody RegistroEspecialRequest datos, Authentication auth) {
        return registroService.crear(datos, auth.getName());
    }

    @PutMapping("/{id}")
    public RegistroEspecialResponse editar(@PathVariable Long id, @Valid @RequestBody RegistroEspecialRequest datos,
                                           Authentication auth) {
        return registroService.editar(id, datos, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id, Authentication auth) {
        registroService.eliminar(id, auth.getName());
    }

    @GetMapping("/{id}/historial")
    public List<HistorialItem> historial(@PathVariable Long id, Authentication auth) {
        return registroService.historial(id, auth.getName());
    }

    @PostMapping("/{id}/enviar")
    public RegistroEspecialResponse enviar(@PathVariable Long id,
                                           @Valid @RequestBody(required = false) EnvioRequest datos,
                                           Authentication auth) {
        return registroService.enviar(id, auth.getName(), datos);
    }
}
