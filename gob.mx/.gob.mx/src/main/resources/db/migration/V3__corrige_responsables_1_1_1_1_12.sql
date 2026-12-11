-- V3: corrige la instancia responsable de la línea 1.1.1.1.12 del Programa Especial.
-- En el Excel original el texto venía cortado ("SMADSOT y S"); según el documento oficial
-- son SMADSOT y SI (Secretaría de Infraestructura del Estado de Puebla).
-- En una base nueva esta tabla aún está vacía aquí (el catálogo se carga después desde el CSV,
-- ya corregido), así que el update no toca nada y no hace daño.
update lineas_accion_especial
set responsables = 'SMADSOT y SI'
where clave = '1.1.1.1.12' and responsables = 'SMADSOT y S';
