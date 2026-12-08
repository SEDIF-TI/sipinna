package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.EstrategiaEspecialCatalogo;
import com.sippina.gob.mx.service.CatalogoEspecialService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catálogo del Programa Especial (cualquier usuario con sesión, como los demás catálogos). */
@RestController
@RequestMapping("/api/catalogos/especial")
public class CatalogoEspecialController {

    private final CatalogoEspecialService catalogoService;

    public CatalogoEspecialController(CatalogoEspecialService catalogoService) {
        this.catalogoService = catalogoService;
    }

    /** Las 3 estrategias con sus 27 líneas de acción anidadas: con una llamada se llenan los 2 selects. */
    @GetMapping("/estrategias")
    public List<EstrategiaEspecialCatalogo> estrategias() {
        return catalogoService.estrategias();
    }
}
