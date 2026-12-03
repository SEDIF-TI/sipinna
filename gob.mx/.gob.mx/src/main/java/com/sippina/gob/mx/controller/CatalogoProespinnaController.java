package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.AccionPuntualCatalogo;
import com.sippina.gob.mx.dto.ObjetivoCatalogo;
import com.sippina.gob.mx.service.CatalogoProespinnaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Catálogos nuevos del formato PROESPINNA 2026. Basta con tener sesión.
 * Está separado de CatalogoController para no tocar ese archivo.
 */
@RestController
@RequestMapping("/api/catalogos")
public class CatalogoProespinnaController {

    private final CatalogoProespinnaService catalogoService;

    public CatalogoProespinnaController(CatalogoProespinnaService catalogoService) {
        this.catalogoService = catalogoService;
    }

    /** Los 4 objetivos prioritarios, cada uno con sus estrategias. */
    @GetMapping("/objetivos")
    public List<ObjetivoCatalogo> objetivos() {
        return catalogoService.objetivos();
    }

    /** Acciones puntuales; ?estrategiaId=15 filtra las de una estrategia. */
    @GetMapping("/acciones-puntuales")
    public List<AccionPuntualCatalogo> accionesPuntuales(@RequestParam(required = false) Long estrategiaId) {
        return catalogoService.accionesPuntuales(estrategiaId);
    }
}
