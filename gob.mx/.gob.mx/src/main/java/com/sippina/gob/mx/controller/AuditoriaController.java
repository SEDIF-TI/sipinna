package com.sippina.gob.mx.controller;

import com.sippina.gob.mx.dto.AuditoriaResponse;
import com.sippina.gob.mx.dto.PaginaResponse;
import com.sippina.gob.mx.service.AuditoriaService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/auditoria")
@RequiredArgsConstructor
public class AuditoriaController {

    private final AuditoriaService auditoriaService;

    /**
     * Bitácora paginada (solo superadministrador).
     * Ej: /api/auditoria?page=0&size=20&accion=LOGIN_FALLIDO&desde=2026-12-01&sort=fecha,desc
     */
    @GetMapping
    @PreAuthorize("hasAuthority('GESTIONAR_USUARIOS')")
    public PaginaResponse<AuditoriaResponse> buscar(
            @RequestParam(required = false) String usuario,
            @RequestParam(required = false) String accion,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @PageableDefault(size = 20, sort = "fecha", direction = Sort.Direction.DESC) Pageable pageable) {
        return auditoriaService.buscar(usuario, accion, desde, hasta, pageable);
    }
}
