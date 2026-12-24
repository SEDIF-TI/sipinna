package com.sippina.gob.mx.catalogo;

import com.sippina.gob.mx.comun.ItemCatalogo;
import com.sippina.gob.mx.comun.Programa;
import com.sippina.gob.mx.periodo.PeriodoCapturableResponse;
import com.sippina.gob.mx.periodo.ProrrogaService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catálogos para los combos del formulario. Basta con tener sesión. */
@RestController
@RequestMapping("/api/catalogos")
public class CatalogoController {

    private final CatalogoService catalogoService;
    private final ProrrogaService prorrogaService;

    public CatalogoController(CatalogoService catalogoService, ProrrogaService prorrogaService) {
        this.catalogoService = catalogoService;
        this.prorrogaService = prorrogaService;
    }

    @GetMapping("/estrategias")
    public List<ItemCatalogo> estrategias(@RequestParam(defaultValue = "PROESPINNA") String programa) {
        return catalogoService.estrategias(programa);
    }

    @GetMapping("/municipios")
    public List<ItemCatalogo> municipios() {
        return catalogoService.municipios();
    }

    @GetMapping("/secretarias")
    public List<ItemCatalogo> secretarias(@RequestParam(required = false) String programa) {
        return catalogoService.secretarias(Programa.de(programa));
    }

    /** Periodos donde el usuario puede capturar: abiertos + los que tengan prórroga vigente para su secretaría. */
    @GetMapping("/periodos-abiertos")
    public List<PeriodoCapturableResponse> periodosAbiertos(Authentication auth) {
        return prorrogaService.capturables(auth.getName());
    }
}
