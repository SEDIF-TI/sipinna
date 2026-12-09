package com.sippina.gob.mx.proespinna;

import com.sippina.gob.mx.comun.HistorialItem;
import java.util.List;

public record DetalleSeguimientoResponse(RegistroProespinnaResponse registro, List<HistorialItem> historial) {
}
