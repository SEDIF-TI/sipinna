import { useCallback, useEffect, useState } from 'react';
import type { InfoPagina, Pagina } from '../api/pagina';

/**
 * Lleva un listado paginado del backend. `pedir` debe venir de useCallback con
 * los filtros como dependencias: cuando cambia, se vuelve a la primera página.
 */
export function usePaginado<T>(pedir: ((page: number) => Promise<Pagina<T>>) | null) {
  const [actual, setActual] = useState({ pedir, pagina: 0 });
  // Filtros nuevos = página 0 (se ajusta durante el render, sin un efecto extra).
  if (actual.pedir !== pedir) setActual({ pedir, pagina: 0 });
  const pagina = actual.pedir === pedir ? actual.pagina : 0;

  const [datos, setDatos] = useState<Pagina<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  // Qué combinación ya respondió; si no es la actual, se está cargando.
  const [respondio, setRespondio] = useState<{
    pedir: typeof pedir;
    pagina: number;
    vuelta: number;
  } | null>(null);
  const cargando =
    !!pedir && (respondio?.pedir !== pedir || respondio.pagina !== pagina || respondio.vuelta !== vuelta);

  useEffect(() => {
    if (!pedir) return;
    let cancelado = false;
    const listo = () => setRespondio({ pedir, pagina, vuelta });
    pedir(pagina)
      .then((p) => {
        if (cancelado) return;
        // Si se borró lo último de la última página, se va a la anterior.
        if (p.content.length === 0 && pagina > 0 && p.page.totalPages > 0) {
          setActual({ pedir, pagina: p.page.totalPages - 1 });
          return;
        }
        setDatos(p);
        setError(null);
        listo();
      })
      .catch((e) => {
        if (cancelado) return;
        setError(e instanceof Error ? e.message : 'No se pudo cargar la lista.');
        listo();
      });
    return () => {
      cancelado = true;
    };
  }, [pedir, pagina, vuelta]);

  const irA = useCallback((n: number) => setActual((a) => ({ ...a, pagina: n })), []);
  const recargar = useCallback(() => setVuelta((v) => v + 1), []);

  return {
    filas: datos?.content ?? [],
    info: datos?.page ?? null,
    pagina,
    irA,
    /** true también mientras llega la primera respuesta. */
    cargando,
    /** true solo en la primera carga (para mostrar el indicador grande). */
    primeraCarga: cargando && !datos,
    error,
    recargar,
  } satisfies {
    filas: T[];
    info: InfoPagina | null;
    pagina: number;
    irA: (n: number) => void;
    cargando: boolean;
    primeraCarga: boolean;
    error: string | null;
    recargar: () => void;
  };
}

/** El valor, pero solo después de que deja de cambiar `ms` milisegundos (para buscadores). */
export function useDiferido<T>(valor: T, ms = 350): T {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return diferido;
}
