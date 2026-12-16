import { createContext, useCallback, useContext, useMemo, useState } from 'react';

/**
 * Observaciones por sección (punto 1, 2, 3… del formato).
 *
 * El backend guarda hoy UN texto por decisión (máx. 2000 caracteres). Para no esperar un cambio en Spring,
 * las observaciones por punto viajan en ese mismo texto, una por renglón, con un formato que se lee bien
 * aunque se vea en otra pantalla o en un reporte:
 *
 *   Punto 2 · Objetivo, estrategia y acción puntual: La acción 4.2.6 no corresponde…
 *   Punto 3 · Acción realizada: El nombre tiene un error de dedo.
 *   General: Revisa también las fechas.
 *
 * `componer` arma ese texto y `separar` lo vuelve a partir por punto. Un comentario viejo (sin "Punto N")
 * queda completo como comentario general, así que todo lo anterior se sigue leyendo igual.
 */

export const MAX_COMENTARIO = 2000;
const LINEA = /^Punto (\d+)(?: · ([^:]*))?: (.+)$/;

/** Observaciones que se repiten mucho: un clic las agrega al comentario (se pueden editar después). */
export const FRASES = [
  'Falta desglosar la población por municipio.',
  'Las fechas no coinciden con el mes reportado.',
  'La descripción no explica qué se hizo ni con quién.',
  'Revisa el total de NNA beneficiados.',
  'La acción puntual no corresponde a la actividad.',
];

const enUnRenglon = (t) => t.trim().replace(/\s*\n\s*/g, ' ');

/**
 * @param {{ porSeccion: Record<string, string>, titulos?: Record<string, string>, general?: string }} p
 * @returns {string}
 */
export function componer({ porSeccion, titulos = {}, general }) {
  const lineas = Object.keys(porSeccion)
    .filter((n) => porSeccion[n]?.trim())
    .sort((a, b) => Number(a) - Number(b))
    .map((n) => `Punto ${n}${titulos[n] ? ` · ${titulos[n].replace(/:/g, '')}` : ''}: ${enUnRenglon(porSeccion[n])}`);
  if (general?.trim()) lineas.push(lineas.length ? `General: ${enUnRenglon(general)}` : general.trim());
  return lineas.join('\n');
}

/**
 * @param {string | null | undefined} texto
 * @returns {{ porSeccion: Record<string, string>, nombres: Record<string, string>, general: string | null, total: number }}
 */
export function separar(texto) {
  const porSeccion = {};
  const nombres = {};
  const otras = [];
  for (const linea of (texto ?? '').split('\n')) {
    const m = linea.match(LINEA);
    if (m) {
      porSeccion[m[1]] = m[3];
      if (m[2]) nombres[m[1]] = m[2];
    } else if (linea.trim()) otras.push(linea.replace(/^General: /, ''));
  }
  return { porSeccion, nombres, general: otras.join('\n') || null, total: Object.keys(porSeccion).length };
}

/** "2. Objetivo, estrategia y acción puntual" → { n: '2', nombre: 'Objetivo, estrategia y acción puntual' }. */
export function numeroDe(titulo) {
  const m = typeof titulo === 'string' ? titulo.match(/^(\d+)\.\s*(.*?)\s*\*?\s*$/) : null;
  return m ? { n: m[1], nombre: m[2] } : null;
}

/**
 * Lo que comparten la pantalla y sus secciones (Bloque). Sin proveedor (Consulta), las secciones se ven igual
 * que siempre.
 * - modo 'revisar' (administrador): obs, anteriores, editando, abrir, guardar, quitar, cancelar, registrarTitulo.
 * - modo 'revisar' en un reenvío: también `respuestas` (lo que contestó la capturista por punto) e `hilos`.
 * - modo 'corregir' (capturista): obs, nombres, general, atendidas, alternar, respuestas, responder, borrarRespuesta,
 *   hilos, orden, abierta, abrir, cerrar.
 */
export const ObservacionesContext = createContext(null);
export const useObservaciones = () => useContext(ObservacionesContext);

/** Color del borde de la sección según su estado (undefined = el de siempre). */
export function bordeDe(ctx, n) {
  if (!ctx) return undefined;
  if (ctx.modo === 'revisar') {
    if (ctx.editando === n) return 'primary.main';
    return ctx.obs[n] ? '#E8B54A' : undefined;
  }
  if (!ctx.obs[n]) return undefined;
  return ctx.atendidas.includes(n) ? '#9CCBA9' : 'error.main';
}

/**
 * Qué puntos marcó la capturista como "Ya lo corregí". Se guarda en este equipo, por cuenta y registro, junto
 * con el texto de las observaciones: si el administrador lo regresa otra vez con otras, la lista empieza de cero.
 */
export function useAtendidas(clave, texto) {
  const [atendidas, setAtendidas] = useState(() => {
    try {
      const g = JSON.parse(localStorage.getItem(clave));
      return g?.texto === texto ? g.puntos : [];
    } catch {
      return [];
    }
  });
  const alternar = useCallback(
    (n) =>
      setAtendidas((a) => {
        const nuevas = a.includes(n) ? a.filter((x) => x !== n) : [...a, n];
        try {
          localStorage.setItem(clave, JSON.stringify({ texto, puntos: nuevas }));
        } catch {
          // sin almacenamiento la marca dura mientras la pantalla esté abierta
        }
        return nuevas;
      }),
    [clave, texto],
  );
  return [atendidas, alternar];
}

/**
 * Mensajes que la capturista escribe en el chat de cada punto mientras corrige (aún sin enviar al backend).
 * Se guardan en este equipo, como las marcas de los puntos respondidos, y viajan juntos al reenviar
 * (`textoRespuesta`), en el mismo formato por punto que las observaciones.
 * @returns {[Record<string, string[]>, (n: string, t: string) => void, (n: string, i: number) => void]}
 */
export function useRespuestas(clave, texto) {
  const [respuestas, setRespuestas] = useState(() => {
    try {
      const g = JSON.parse(localStorage.getItem(clave));
      if (g?.texto !== texto) return {};
      // Versión anterior: un solo texto por punto.
      return Object.fromEntries(Object.entries(g.respuestas ?? {}).map(([n, v]) => [n, [].concat(v).filter(Boolean)]));
    } catch {
      return {};
    }
  });
  const cambiar = useCallback(
    (fn) =>
      setRespuestas((r) => {
        const nuevas = fn(r);
        try {
          localStorage.setItem(clave, JSON.stringify({ texto, respuestas: nuevas }));
        } catch {
          // sin almacenamiento los mensajes duran mientras la pantalla esté abierta
        }
        return nuevas;
      }),
    [clave, texto],
  );
  const responder = useCallback((n, t) => cambiar((r) => ({ ...r, [n]: [...(r[n] ?? []), t] })), [cambiar]);
  const borrar = useCallback(
    (n, i) => cambiar((r) => ({ ...r, [n]: (r[n] ?? []).filter((_, k) => k !== i) })),
    [cambiar],
  );
  return [respuestas, responder, borrar];
}

/** Texto que se manda al reenviar: los mensajes de cada punto observado, unidos en su renglón. */
export function textoRespuesta(ctx) {
  if (!ctx) return '';
  const porSeccion = Object.fromEntries(
    ctx.orden.filter((n) => ctx.respuestas[n]?.length).map((n) => [n, ctx.respuestas[n].join(' · ')]),
  );
  return componer({ porSeccion, titulos: ctx.nombres });
}

/**
 * Conversación de cada punto, sacada del historial del registro (de lo más viejo a lo más nuevo):
 * lo que pidió el administrador al regresarlo y lo que contestó la capturista al reenviarlo.
 * @param {{ estatusAnterior?: string, estatusNuevo: string, comentario?: string, usuario: string, fecha: string }[]} historial
 * @returns {Record<string, { de: 'admin' | 'capturista', texto: string, usuario: string, fecha: string }[]>}
 */
export function hilosDe(historial) {
  const hilos = {};
  [...(historial ?? [])]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .forEach((h) => {
      const de =
        h.estatusNuevo === 'OBSERVADO'
          ? 'admin'
          : h.estatusNuevo === 'ENVIADO' && h.estatusAnterior === 'OBSERVADO'
            ? 'capturista'
            : null;
      if (!de) return;
      Object.entries(separar(h.comentario).porSeccion).forEach(([n, texto]) => {
        (hilos[n] ??= []).push({ de, texto, usuario: h.usuario, fecha: h.fecha });
      });
    });
  return hilos;
}

/**
 * Todo lo que necesita la capturista para corregir: qué pidió el administrador por punto, cuáles ya marcó,
 * y cuál globo está abierto. Lo usan los dos formularios.
 *
 * @param {{ activo: boolean, texto: string, clave: string, historial?: object[] | null }} p  activo = el registro está
 *        regresado y se puede editar; historial = el del registro, para armar el chat de cada punto.
 * @returns {{ contexto: object | null }}  null = no hay observaciones por punto (o no aplica).
 */
export function useCorreccion({ activo, texto, clave, historial }) {
  const observaciones = useMemo(() => separar(texto), [texto]);
  const [atendidas, alternar] = useAtendidas(clave, texto);
  const [respuestas, responder, borrarRespuesta] = useRespuestas(`${clave}.respuestas`, texto);
  const hilos = useMemo(() => hilosDe(historial), [historial]);
  const [abierta, setAbierta] = useState(null);
  const orden = Object.keys(observaciones.porSeccion).sort((a, b) => Number(a) - Number(b));
  if (!activo || !orden.length) return { contexto: null };
  return {
    contexto: {
      modo: 'corregir',
      obs: observaciones.porSeccion,
      nombres: observaciones.nombres,
      general: observaciones.general,
      atendidas,
      alternar,
      respuestas,
      responder,
      borrarRespuesta,
      hilos,
      orden,
      abierta,
      abrir: setAbierta,
      cerrar: () => setAbierta(null),
    },
  };
}
