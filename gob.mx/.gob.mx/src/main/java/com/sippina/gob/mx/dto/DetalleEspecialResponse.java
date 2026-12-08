package com.sippina.gob.mx.dto;

import java.util.List;

public record DetalleEspecialResponse(RegistroEspecialResponse registro, List<HistorialItem> historial) {
}
