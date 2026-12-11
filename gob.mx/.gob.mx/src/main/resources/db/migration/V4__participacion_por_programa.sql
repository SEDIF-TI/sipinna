-- V4: en qué programa participa cada dependencia, según las listas desplegables de los formatos
-- oficiales 2026 (PROESPINNA: 15 dependencias; Programa Especial: 12).
-- Sin esto, cualquier dependencia podía capturar en los dos programas.

alter table secretarias add column if not exists participa_proespinna boolean not null default false;
alter table secretarias add column if not exists participa_especial boolean not null default false;

-- Base que ya existía: se marcan por nombre (son los mismos nombres que cargó el CSV).
-- En una base nueva la tabla está vacía aquí y estas líneas no tocan nada:
-- el inicializador marca las banderas al cargar dependencias-oficiales.csv.
update secretarias set participa_proespinna = true where nombre in (
    'Secretaría de Salud del Estado de Puebla',
    'Secretaría de Deporte y Juventud del Estado de Puebla',
    'Secretaría de Desarrollo Turístico del Estado de Puebla',
    'Secretaría de Arte y Cultura del Estado de Puebla',
    'Secretaría de Desarrollo Económico y Trabajo del Estado de Puebla',
    'Secretaría de Infraestructura del Estado de Puebla',
    'Secretaría de Educación Pública del Estado de Puebla',
    'Secretaría de Medio Ambiente, Desarrollo Sustentable y Ordenamiento Territorial',
    'Consejo de la Judicatura del Poder Judicial del Estado de Puebla',
    'Secretaría de Seguridad Pública del Estado de Puebla',
    'Comisión de Derechos Humanos del Estado de Puebla',
    'Fiscalía General del Estado de Puebla',
    'Secretaría de Bienestar del Estado de Puebla',
    'Secretaría de Planeación, Finanzas y Administración del Estado de Puebla',
    'Secretaría de Gobernación del Estado de Puebla',
    'Secretaría de Prueba');

update secretarias set participa_especial = true where nombre in (
    'Secretaría de Bienestar del Estado de Puebla',
    'Secretaría de Deporte y Juventud del Estado de Puebla',
    'Sistema para el Desarrollo Integral de la Familia del Estado de Puebla',
    'Secretaría de Arte y Cultura del Estado de Puebla',
    'Museos del Estado de Puebla',
    'ISSSTEP del Estado de Puebla',
    'Secretaría de Educación Pública del Estado de Puebla',
    'Secretaría de Medio Ambiente, Desarrollo Sustentable y Ordenamiento Territorial',
    'Secretaría de Gobernación del Estado de Puebla',
    'Secretaría de Seguridad Pública del Estado de Puebla',
    'Comisión de Derechos Humanos del Estado de Puebla',
    'Secretaría de las Mujeres del Estado de Puebla',
    'Secretaría de Prueba');
