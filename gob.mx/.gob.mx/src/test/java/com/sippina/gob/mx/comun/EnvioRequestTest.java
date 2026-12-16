package com.sippina.gob.mx.comun;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class EnvioRequestTest {

    @Test
    void primerEnvioIgnoraLaRespuesta() {
        assertEquals("Enviado a revisión",
                EnvioRequest.comentarioDe(EstatusRegistro.BORRADOR, new EnvioRequest("Punto 1 · Periodo: listo")));
    }

    @Test
    void reenvioSinRespuestaUsaElTextoDeSiempre() {
        assertEquals("Reenviado con correcciones", EnvioRequest.comentarioDe(EstatusRegistro.OBSERVADO, null));
        assertEquals("Reenviado con correcciones",
                EnvioRequest.comentarioDe(EstatusRegistro.OBSERVADO, new EnvioRequest("   ")));
    }

    @Test
    void reenvioConRespuestaLaGuardaEnElHistorial() {
        assertEquals("Punto 2 · Objetivo: Ya cambié la acción puntual.",
                EnvioRequest.comentarioDe(EstatusRegistro.OBSERVADO,
                        new EnvioRequest("  Punto 2 · Objetivo: Ya cambié la acción puntual.  ")));
    }
}
