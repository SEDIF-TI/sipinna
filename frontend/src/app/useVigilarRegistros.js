import { useEffect } from 'react';
import { useAvisar } from '../comun/avisos/Avisos';
import { separar } from '../comun/observaciones';
import { especialApi } from '../modulos/especial/api';
import { proespinnaApi } from '../modulos/proespinna/api';

/** El Inicio escucha este evento para volver a pedir la lista cuando cambia el estatus de algo. */
export const EVENTO_REGISTROS = 'sipinna:registros';

const PROGRAMAS = [
  { clave: 'proespinna', api: proespinnaApi, formulario: (id) => `/captura/${id}` },
  { clave: 'especial', api: especialApi, formulario: (id) => `/captura/especial/${id}` },
];
const EN_ESPERA = ['ENVIADO', 'EN_REVISION'];

/**
 * Avisa al capturista cuando el administrador aprueba o regresa uno de sus registros.
 *
 * Igual que con los periodos, se pregunta (al entrar, cada minuto y al volver a la pestaña), pero
 * solo por lo que está EN ESPERA: es una lista corta. Si un registro que estaba en espera ya no
 * aparece, cambió de estatus: se pide ese registro para saber si se aprobó o se regresó.
 * Lo que estaba en espera se guarda por cuenta en localStorage, así que si lo revisaron mientras
 * no estaba, el aviso llega la próxima vez que entre.
 *
 * @param {{ activo: boolean, token: string, cuenta: string }} p
 */
export function useVigilarRegistros({ activo, token, cuenta }) {
  const avisar = useAvisar();

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    const clave = `sipinna.enEspera.${cuenta}`;

    const enEspera = async (p) => {
      const listas = await Promise.all(EN_ESPERA.map((estatus) => p.api.misRegistros(token, { estatus, size: 100 })));
      return listas.flatMap((l) => l.content).map((r) => `${p.clave}-${r.id}`);
    };

    const revisar = async () => {
      let ahora;
      try {
        ahora = (await Promise.all(PROGRAMAS.map(enEspera))).flat();
      } catch {
        return; // sin conexión: se vuelve a intentar en la siguiente vuelta
      }
      if (!vivo) return;
      let antes = null;
      try {
        antes = JSON.parse(localStorage.getItem(clave));
        localStorage.setItem(clave, JSON.stringify(ahora));
      } catch {
        // sin almacenamiento no hay con qué comparar
      }
      if (!antes) return; // primera vez de esta cuenta: solo se guarda

      const cambiaron = antes.filter((fila) => !ahora.includes(fila));
      if (!cambiaron.length) return;
      const registros = await Promise.all(
        cambiaron.map((fila) => {
          const [programa, id] = fila.split('-');
          const p = PROGRAMAS.find((x) => x.clave === programa);
          return p.api
            .obtener(token, Number(id))
            .then((r) => ({ r, p }))
            .catch(() => null); // se eliminó o no hay conexión: no se avisa
        }),
      );
      if (!vivo) return;
      registros.filter(Boolean).forEach(({ r, p }) => {
        if (r.estatus === 'APROBADO') {
          avisar(`Se aprobó «${r.nombreActividad}».`, { tipo: 'exito', importante: true });
        } else if (r.estatus === 'OBSERVADO') {
          const { total } = separar(r.observacion);
          avisar(
            total > 1
              ? `El administrador regresó «${r.nombreActividad}» con ${total} observaciones.`
              : `El administrador regresó «${r.nombreActividad}»${r.observacion && !total ? `: ${r.observacion}` : ' con observaciones.'}`,
            { tipo: 'info', importante: true, accion: { texto: 'Corregir', ruta: p.formulario(r.id) } },
          );
        }
      });
      window.dispatchEvent(new CustomEvent(EVENTO_REGISTROS));
    };

    revisar();
    const reloj = setInterval(revisar, 60_000);
    const alVolver = () => document.visibilityState === 'visible' && revisar();
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      vivo = false;
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [activo, token, cuenta, avisar]);
}
