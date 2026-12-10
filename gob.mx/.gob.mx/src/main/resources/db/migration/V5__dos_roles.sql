-- V5: el sistema queda con DOS roles.
--   ADMINISTRADOR = Secretaría Ejecutiva: revisa, reporta y administra usuarios, secretarías y periodos.
--   USUARIO       = capturista de una dependencia.
-- El rol SUPERADMINISTRADOR no se usaba aparte del administrador, así que desaparece.
-- (Los permisos del ADMINISTRADOR, incluido el nuevo GESTIONAR_PERIODOS, los pone DataInitializer al arrancar.)

-- 1. Quien tuviera el rol SUPERADMINISTRADOR pasa a ADMINISTRADOR.
update usuarios
   set rol_id = (select id from roles where nombre = 'ADMINISTRADOR')
 where rol_id = (select id from roles where nombre = 'SUPERADMINISTRADOR')
   and exists (select 1 from roles where nombre = 'ADMINISTRADOR');

-- 2. La cuenta inicial "superadmin" ya no se usa: se DESACTIVA (no se borra, porque su historial,
--    aprobaciones y auditoría hacen referencia a ella). Solo si hay otro administrador activo.
update usuarios
   set activo = false
 where username = 'superadmin'
   and exists (select 1 from usuarios u join roles r on r.id = u.rol_id
                where r.nombre = 'ADMINISTRADOR' and u.activo and u.username <> 'superadmin');

-- 3. Se borra el rol y sus permisos.
delete from rol_permiso where rol_id in (select id from roles where nombre = 'SUPERADMINISTRADOR');
delete from roles where nombre = 'SUPERADMINISTRADOR'
   and not exists (select 1 from usuarios u join roles r on r.id = u.rol_id where r.nombre = 'SUPERADMINISTRADOR');
