// Listados paginados del backend (PaginaResponse.java).

/**
 * @typedef {Object} InfoPagina
 * @property {number} size
 * @property {number} number
 * @property {number} totalElements
 * @property {number} totalPages
 */

/**
 * { content: [...], page: { size, number, totalElements, totalPages } }; number empieza en 0.
 * @template T
 * @typedef {Object} Pagina
 * @property {T[]} content
 * @property {InfoPagina} page
 */

/**
 * page empieza en 0; size máximo 100; sort = "campo,asc" o "campo,desc".
 * @typedef {Object} ParamsPagina
 * @property {number} [page]
 * @property {number} [size]
 * @property {string} [sort]
 */

/**
 * @typedef {string | number | boolean | null | undefined} Valor
 */

/** Arma "?a=1&b=dos" sin los valores vacíos. */
export function query(params) {
  const partes = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

export const MAXIMO_POR_PAGINA = 100;

/**
 * Junta todas las páginas de un listado (para Consulta, Reportes y combos).
 * Pide la primera y luego el resto en paralelo.
 */
export async function todasLasPaginas(pedir) {
  const primera = await pedir(0, MAXIMO_POR_PAGINA);
  const resto = await Promise.all(
    Array.from({ length: Math.max(0, primera.page.totalPages - 1) }, (_, i) => pedir(i + 1, MAXIMO_POR_PAGINA)),
  );
  return [primera, ...resto].flatMap((p) => p.content);
}
