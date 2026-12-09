-- V2: índices para las consultas más frecuentes (bandejas, reportes y limpieza de tokens).
-- Una llave foránea en PostgreSQL NO crea índice sola: sin estos, filtrar por secretaría,
-- periodo o estatus recorre toda la tabla. "if not exists" la hace segura de volver a correr.

-- PROESPINNA
create index if not exists idx_reg_proespinna_secretaria on registros_proespinna (secretaria_id);
create index if not exists idx_reg_proespinna_periodo_estatus on registros_proespinna (periodo_id, estatus);
create index if not exists idx_hist_registros_registro on historial_registros (registro_id);

-- Programa Especial
create index if not exists idx_reg_especial_secretaria on registros_especial (secretaria_id);
create index if not exists idx_reg_especial_periodo_estatus on registros_especial (periodo_id, estatus);
create index if not exists idx_reg_especial_beneficiario_registro on registro_especial_beneficiario (registro_id);
create index if not exists idx_hist_especial_registro on historial_especial (registro_id);

-- Bitácora y tokens
create index if not exists idx_auditoria_fecha on auditoria (fecha desc);
create index if not exists idx_tokens_revocados_expiracion on tokens_revocados (expiracion);
create index if not exists idx_tokens_recuperacion_usuario on tokens_recuperacion (usuario_id);
