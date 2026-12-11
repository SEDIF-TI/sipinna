import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

const PREFIJO = 'sipinna.copia.';

/** Clave de la copia local: una por cuenta, programa y registro ('nuevo' si aún no tiene id). */
export const claveCopia = (cuenta, programa, id) => `${PREFIJO}${cuenta}.${programa}.${id ?? 'nuevo'}`;

function leer(clave) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}
function borrar(clave) {
  try {
    localStorage.removeItem(clave);
  } catch {
    // Sin almacenamiento (modo privado estricto): no hay copia que borrar.
  }
}

/**
 * Copias locales de una cuenta que siguen pendientes (para avisar en el Inicio).
 * @returns {{ clave: string, programa: string, id: string, nombre: string, fecha: number }[]}
 */
export function copiasPendientes(cuenta) {
  const lista = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (!clave?.startsWith(`${PREFIJO}${cuenta}.`)) continue;
      const copia = leer(clave);
      if (!copia) continue;
      const [programa, id] = clave.slice(PREFIJO.length + String(cuenta).length + 1).split('.');
      lista.push({ clave, programa, id, nombre: copia.valores?.nombreActividad || 'Sin nombre', fecha: copia.fecha });
    }
  } catch {
    return [];
  }
  return lista.sort((a, b) => b.fecha - a.fecha);
}

/** Escribe la copia pendiente (si hay) y la marca como escrita. */
function escribir(pendiente) {
  if (!pendiente.current) return;
  try {
    localStorage.setItem(
      pendiente.current.clave,
      JSON.stringify({ valores: pendiente.current.valores, fecha: Date.now() }),
    );
  } catch {
    // Almacenamiento lleno o bloqueado: el formulario sigue funcionando sin copia.
  }
  pendiente.current = null;
}

const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Protege lo que el capturista escribe en un formulario:
 * 1. Copia local en localStorage cada segundo que haya cambios sin guardar (sobrevive a un corte de red,
 *    a cerrar la pestaña o a que venza la sesión). Al guardar en el servidor se borra.
 * 2. Pregunta antes de salir con cambios: dentro de la app (useBlocker) y al cerrar o recargar (beforeunload).
 *
 * @param {{ clave: string, valores: object, guardados: object, activo: boolean }} opciones
 *   valores = lo que hay en pantalla; guardados = lo último que confirmó el servidor.
 * @returns {{ sucio: boolean, copia: { valores: object, fecha: number } | null, descartarCopia: () => void,
 *             blocker: import('react-router').Blocker }}
 */
export function useProtegerCaptura({ clave, valores, guardados, activo }) {
  const sucio = activo && !iguales(valores, guardados);

  // La copia que había al abrir (solo si es distinta de lo guardado): se ofrece recuperarla.
  const [copia, setCopia] = useState(() => {
    const c = leer(clave);
    return c && activo && !iguales(c.valores, guardados) ? c : null;
  });
  // Lo que falta escribir en la copia (por la pausa) y si el capturista decidió descartar sus cambios.
  const pendiente = useRef(null);
  const descartado = useRef(false);
  const descartarCopia = useCallback(() => {
    setCopia(null);
    descartado.current = true;
    pendiente.current = null;
    borrar(clave);
  }, [clave]);

  // Guardar la copia (con una pausa para no escribir en cada tecla).
  useEffect(() => {
    // Un registro que ya no se puede editar (se envió desde otra pestaña, por ejemplo) no necesita copia.
    if (!activo) {
      borrar(clave);
      return;
    }
    if (!sucio) {
      pendiente.current = null;
      // Mientras se muestra el aviso de "Recuperar", no se borra la copia vieja.
      if (!copia) borrar(clave);
      return;
    }
    descartado.current = false;
    pendiente.current = { clave, valores };
    const t = setTimeout(() => escribir(pendiente), 800);
    return () => clearTimeout(t);
  }, [activo, sucio, clave, valores, copia]);

  // Si el formulario se cierra de golpe (venció la sesión) antes de la pausa, se escribe lo último.
  useEffect(
    () => () => {
      if (!descartado.current) escribir(pendiente);
    },
    [],
  );

  // Un registro nuevo cambia de clave al recibir su id: la copia "nuevo" ya no hace falta.
  const claveAnterior = useRef(clave);
  useEffect(() => {
    if (claveAnterior.current !== clave && claveAnterior.current.endsWith('.nuevo')) borrar(claveAnterior.current);
    claveAnterior.current = clave;
  }, [clave]);

  // Cerrar o recargar la pestaña: el navegador muestra su propio aviso.
  useEffect(() => {
    if (!sucio) return;
    const alSalir = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', alSalir);
    return () => window.removeEventListener('beforeunload', alSalir);
  }, [sucio]);

  // Navegar dentro de la app. Las navegaciones que el propio formulario hace al guardar o enviar
  // llevan state.sinConfirmar y pasan directo.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      sucio && !nextLocation.state?.sinConfirmar && currentLocation.pathname !== nextLocation.pathname,
  );

  return { sucio, copia, descartarCopia, blocker };
}
