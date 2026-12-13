-- V5: dos cambios.
--
-- 1) Borradores a medias: un registro en BORRADOR puede guardarse con solo el nombre de la actividad.
--    Estas columnas dejan de ser obligatorias en la BASE; la regla "todo completo" la aplica el backend
--    al ENVIAR (RegistroProespinnaService / RegistroEspecialService .validarCompleto).
--    Los registros que ya existen no cambian: todos siguen completos.

alter table registros_proespinna
    alter column estrategia_id    drop not null,
    alter column accion_puntual   drop not null,
    alter column descripcion      drop not null,
    alter column cobertura        drop not null,
    alter column fecha_inicio     drop not null,
    alter column fecha_conclusion drop not null;

alter table registros_especial
    alter column mes_reportado      drop not null,
    alter column estrategia_id      drop not null,
    alter column linea_accion_id    drop not null,
    alter column linea_accion       drop not null,
    alter column descripcion        drop not null,
    alter column cobertura          drop not null,
    alter column poblacion_objetivo drop not null,
    alter column poblacion_atendida drop not null,
    alter column fecha_inicio       drop not null,
    alter column fecha_conclusion   drop not null;

-- 2) Primer ingreso: los usuarios que cree el administrador a partir de ahora deben cambiar su contraseña
--    al entrar. Los que ya existen quedan en false (no se les obliga).
alter table usuarios
    add column debe_cambiar_password boolean not null default false;
