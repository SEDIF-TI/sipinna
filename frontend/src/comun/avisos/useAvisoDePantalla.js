import { useEffect } from 'react';
import { useAvisosContexto } from './Avisos';

const CLAVE_VISTOS = 'sipinna.avisosVistos';

// Avisos de pantalla no importantes que esta cuenta ya vio en este equipo (para no repetirlos).
const leerVistos = (dueno) => {
  try {
    return JSON.parse(localStorage.getItem(`${CLAVE_VISTOS}.${dueno ?? 'sin-sesion'}`)) ?? [];
  } catch {
    return [];
  }
};
const marcarVisto = (dueno, id) => {
  try {
    const vistos = leerVistos(dueno).filter((v) => v !== id);
    localStorage.setItem(`${CLAVE_VISTOS}.${dueno ?? 'sin-sesion'}`, JSON.stringify([id, ...vistos].slice(0, 200)));
  } catch {
    // sin almacenamiento: se volverá a mostrar en la próxima visita
  }
};

/**
 * Lo que antes era un letrero fijo en la pantalla, como gota al entrar.
 * useAvisoDePantalla(sinPeriodo && 'No hay ningún periodo abierto…', { tipo: 'advertencia', importante: true })
 *
 * - `texto` falso = no hay aviso. Si el texto cambia (otro registro, otro error), sale de nuevo.
 * - `importante`: sale en cada visita. Si no, solo la primera vez (por cuenta, en este equipo).
 * - Al salir de la pantalla, si el aviso seguía esperando turno o abierto, se retira.
 *
 * @param {string | false | null | undefined} texto
 * @param {{ tipo?: import('./Avisos').TipoAviso, importante?: boolean, accion?: import('./Avisos').AccionAviso, clave?: string }} [opciones]
 *        `clave`: identifica el aviso cuando el texto cambia pero es "el mismo" (p. ej. incluye fechas).
 */
export default function useAvisoDePantalla(texto, { tipo = 'info', importante = false, accion, clave } = {}) {
  const { avisar, retirar, dueno } = useAvisosContexto();
  const id = clave ?? texto;
  const ruta = accion?.ruta;
  const textoAccion = accion?.texto;
  useEffect(() => {
    if (!texto) return undefined;
    if (!importante && leerVistos(dueno).includes(id)) return undefined;
    const grupo = `pantalla:${id}`;
    avisar(texto, { tipo, grupo, unico: true, accion: ruta ? { ruta, texto: textoAccion } : undefined });
    // Se marca como visto solo si la pantalla sigue abierta un momento (en desarrollo React monta dos veces).
    const t = importante ? null : setTimeout(() => marcarVisto(dueno, id), 1000);
    return () => {
      clearTimeout(t);
      retirar(grupo);
    };
  }, [texto, id, tipo, importante, ruta, textoAccion, dueno, avisar, retirar]);
}
