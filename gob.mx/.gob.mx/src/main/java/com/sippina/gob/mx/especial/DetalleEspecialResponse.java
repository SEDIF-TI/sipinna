package com.sippina.gob.mx.especial;

import com.sippina.gob.mx.comun.HistorialItem;
import java.util.List;

public record DetalleEspecialResponse(RegistroEspecialResponse registro, List<HistorialItem> historial) {
}
