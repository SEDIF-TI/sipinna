import { normalizar } from '../../../comun/texto';

// Filtros de la pantalla Consulta. Sin React, para poder probarlos aparte.

/**
 * @typedef {Object} FiltrosConsulta
 * @property {string} texto
 * @property {string} secretaria
 * @property {string} periodo
 * @property {string} objetivo
 * @property {string} estrategia
 * @property {string} municipio
 * @property {string} estatus
 */

/** '' en un filtro significa "todos". */
export const SIN_FILTROS = {
  texto: '',
  secretaria: '',
  periodo: '',
  objetivo: '',
  estrategia: '',
  municipio: '',
  estatus: '',
};

export function filtrar(registros, f) {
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
export function opciones(registros, de) {
  const m = new Map();
  registros.forEach((r) => de(r).forEach((o) => m.set(o.valor, o.texto)));
  return [...m]
    .map(([valor, texto]) => ({ valor, texto }))
    .sort((a, b) => a.texto.localeCompare(b.texto, 'es', { numeric: true }));
}

export const opcionesDe = {
  secretaria: (r) => [{ valor: String(r.secretaria.id), texto: r.secretaria.nombre }],
  periodo: (r) => [{ valor: String(r.periodo.id), texto: r.periodo.etiqueta }],
  /** Registros anteriores al formato 2026 pueden no tener objetivo. */
  objetivo: (r) =>
    r.objetivo
      ? [
          {
            valor: String(r.objetivo.id),
            texto: `${r.objetivo.clave}. ${r.objetivo.nombre}`,
          },
        ]
      : [],
  estrategia: (r) => [
    {
      valor: String(r.estrategia.id),
      texto: `${r.estrategia.clave} ${r.estrategia.nombre}`,
    },
  ],
  municipio: (r) => r.municipios.map((m) => ({ valor: String(m.id), texto: m.nombre })),
};
