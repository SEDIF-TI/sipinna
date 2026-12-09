import type { Beneficiarios, Estatus, Registro } from '../api/proespinna';
import { nombreMes } from '../fechas';

// Cálculos de Consulta y Reportes. Sin React, para poder probarlos aparte.

export type Opcion = { valor: string; texto: string };

export type FiltrosConsulta = {
  texto: string;
  secretaria: string;
  periodo: string;
  objetivo: string;
  estrategia: string;
  municipio: string;
  estatus: string;
};

/** '' en un filtro significa "todos". */
export const SIN_FILTROS: FiltrosConsulta = {
  texto: '',
  secretaria: '',
  periodo: '',
  objetivo: '',
  estrategia: '',
  municipio: '',
  estatus: '',
};

/** Quita acentos y mayúsculas: "Nutrición" = "nutricion". */
export const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export function filtrar(registros: Registro[], f: FiltrosConsulta): Registro[] {
  const q = normalizar(f.texto.trim());
  return registros.filter(
    (r) =>
      (!f.secretaria || String(r.secretaria.id) === f.secretaria) &&
      (!f.periodo || String(r.periodo.id) === f.periodo) &&
      (!f.objetivo || String(r.objetivo?.id ?? '') === f.objetivo) &&
      (!f.estrategia || String(r.estrategia.id) === f.estrategia) &&
      (!f.estatus || r.estatus === f.estatus) &&
      // Una acción estatal también alcanza al municipio que se busca.
      (!f.municipio || r.cobertura === 'ESTATAL' || r.municipios.some((m) => String(m.id) === f.municipio)) &&
      (!q ||
        [r.nombreActividad, r.accionPuntual, r.descripcion, r.dependenciaAsociada ?? '', r.creadoPor].some((t) =>
          normalizar(t).includes(q),
        )),
  );
}

/** Opciones únicas a partir de los registros, en orden alfabético o numérico. */
export function opciones(registros: Registro[], de: (r: Registro) => Opcion[]): Opcion[] {
  const m = new Map<string, string>();
  registros.forEach((r) => de(r).forEach((o) => m.set(o.valor, o.texto)));
  return [...m]
    .map(([valor, texto]) => ({ valor, texto }))
    .sort((a, b) => a.texto.localeCompare(b.texto, 'es', { numeric: true }));
}

export const opcionesDe = {
  secretaria: (r: Registro) => [{ valor: String(r.secretaria.id), texto: r.secretaria.nombre }],
  periodo: (r: Registro) => [{ valor: String(r.periodo.id), texto: r.periodo.etiqueta }],
  /** Registros anteriores al formato 2026 pueden no tener objetivo. */
  objetivo: (r: Registro) =>
    r.objetivo ? [{ valor: String(r.objetivo.id), texto: `${r.objetivo.clave}. ${r.objetivo.nombre}` }] : [],
  estrategia: (r: Registro) => [
    { valor: String(r.estrategia.id), texto: `${r.estrategia.clave} ${r.estrategia.nombre}` },
  ],
  municipio: (r: Registro) => r.municipios.map((m) => ({ valor: String(m.id), texto: m.nombre })),
};

export type Grupo = { clave: string; texto: string; registros: number; nna: number };

/** Agrupa y suma. De mayor a menor NNA; en empate, por nombre. */
export function agrupar(registros: Registro[], de: (r: Registro) => Opcion[]): Grupo[] {
  const m = new Map<string, Grupo>();
  registros.forEach((r) =>
    de(r).forEach(({ valor, texto }) => {
      const g = m.get(valor) ?? { clave: valor, texto, registros: 0, nna: 0 };
      g.registros += 1;
      g.nna += r.totalNna;
      m.set(valor, g);
    }),
  );
  return [...m.values()].sort(
    (a, b) => b.nna - a.nna || a.texto.localeCompare(b.texto, 'es', { numeric: true }),
  );
}

export function sumarBeneficiarios(registros: Registro[], vacio: Beneficiarios): Beneficiarios {
  const total = { ...vacio };
  const claves = Object.keys(vacio) as (keyof Beneficiarios)[];
  registros.forEach((r) => claves.forEach((c) => (total[c] += r.beneficiarios[c])));
  return total;
}

export type Alcance = 'aprobados' | 'enviados';

/** Por defecto solo cuenta lo aprobado; "enviados" incluye todo menos los borradores. */
export function delAlcance(registros: Registro[], alcance: Alcance): Registro[] {
  const incluye = (e: Estatus) => (alcance === 'aprobados' ? e === 'APROBADO' : e !== 'BORRADOR');
  return registros.filter((r) => incluye(r.estatus));
}

/**
 * Celda de CSV. El texto lo escriben los capturistas: si empieza como fórmula
 * (=, +, -, @) Excel la ejecutaría, así que se le antepone un apóstrofo.
 */
export function celdaCsv(v: string | number): string {
  if (typeof v === 'number') return String(v);
  const seguro = /^\s*[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${seguro.replace(/"/g, '""')}"`;
}

const CLAVES_BENEFICIARIOS: [keyof Beneficiarios, string][] = [
  ['ninas0a5', 'Mujeres 0-5'],
  ['ninas6a8', 'Mujeres 6-8'],
  ['ninas9a11', 'Mujeres 9-11'],
  ['adolescentesMujeres12a14', 'Mujeres 12-14'],
  ['adolescentesMujeres15a17', 'Mujeres 15-17'],
  ['ninos0a5', 'Hombres 0-5'],
  ['ninos6a8', 'Hombres 6-8'],
  ['ninos9a11', 'Hombres 9-11'],
  ['adolescentesHombres12a14', 'Hombres 12-14'],
  ['adolescentesHombres15a17', 'Hombres 15-17'],
];

/** Un renglón por registro. Empieza con BOM para que Excel lea bien los acentos. */
export function aCsv(registros: Registro[], textoEstatus: (e: Estatus) => string): string {
  const encabezado = [
    'Folio', 'Secretaría', 'Siglas', 'Periodo', 'Mes reportado', 'Objetivo', 'Clave de estrategia', 'Estrategia',
    'Acción puntual', 'Dependencias asociadas', 'Programa o actividad', 'Descripción', 'Número de actividades', 'Cobertura', 'Municipios', 'Fecha de inicio',
    'Fecha de conclusión', ...CLAVES_BENEFICIARIOS.map(([, t]) => t), 'Total NNA', 'Estatus', 'Comentarios',
  ];
  const filas = registros.map((r) => [
    r.id, r.secretaria.nombre, r.secretaria.clave, r.periodo.etiqueta, nombreMes(r.mesReportado),
    r.objetivo ? `${r.objetivo.clave}. ${r.objetivo.nombre}` : '', r.estrategia.clave, r.estrategia.nombre,
    r.accionPuntual, r.dependenciaAsociada ?? 'No aplica', r.nombreActividad, r.descripcion, r.numeroActividades ?? 1,
    r.cobertura === 'ESTATAL' ? 'Estatal' : 'Municipal', r.municipios.map((m) => m.nombre).join('; '),
    r.fechaInicio, r.fechaConclusion, ...CLAVES_BENEFICIARIOS.map(([c]) => r.beneficiarios[c]), r.totalNna,
    textoEstatus(r.estatus), r.comentarios ?? '',
  ]);
  return '﻿' + [encabezado, ...filas].map((f) => f.map(celdaCsv).join(',')).join('\r\n') + '\r\n';
}
