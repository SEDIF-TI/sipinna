// Listados paginados del backend (PaginaResponse.java).

export type InfoPagina = { size: number; number: number; totalElements: number; totalPages: number };

/** { content: [...], page: { size, number, totalElements, totalPages } }; number empieza en 0. */
export type Pagina<T> = { content: T[]; page: InfoPagina };

/** page empieza en 0; size máximo 100; sort = "campo,asc" o "campo,desc". */
export type ParamsPagina = { page?: number; size?: number; sort?: string };

type Valor = string | number | boolean | null | undefined;

/** Arma "?a=1&b=dos" sin los valores vacíos. */
export function query(params: Record<string, Valor>): string {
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
export async function todasLasPaginas<T>(pedir: (page: number, size: number) => Promise<Pagina<T>>): Promise<T[]> {
  const primera = await pedir(0, MAXIMO_POR_PAGINA);
  const resto = await Promise.all(
    Array.from({ length: Math.max(0, primera.page.totalPages - 1) }, (_, i) => pedir(i + 1, MAXIMO_POR_PAGINA)),
  );
  return [primera, ...resto].flatMap((p) => p.content);
}
