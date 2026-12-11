import { useEffect } from 'react';
import { useAvisar } from '../comun/avisos/Avisos';
import { catalogoApi } from '../modulos/catalogo/api';

/** El Inicio escucha este evento para mostrar u ocultar los botones de "Nuevo" sin recargar. */
export const EVENTO_PERIODOS = 'sipinna:periodos';

/** Misma clave que usa el Inicio para su gota de "No hay un periodo abierto" (para no avisar dos veces). */
export const claveSinPeriodo = (cuenta) => `sipinna.avisoSinPeriodo.${cuenta}`;

/**
 * Avisa al capturista cuando se abre o se cierra un periodo de captura.
 *
 * El backend no "empuja" avisos al navegador, así que aquí se pregunta: al entrar, cada minuto
 * y cada vez que la persona regresa a la pestaña. Lo último que vio se guarda POR CUENTA en
 * localStorage (sobrevive a cerrar el navegador), así que si el periodo se abrió mientras no
 * estaba, el aviso le llega la próxima vez que entre.
 *
 * @param {{ activo: boolean, token: string, cuenta: string }} p
 */
export function useVigilarPeriodos({ activo, token, cuenta }) {
  const avisar = useAvisar();

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    const clave = `sipinna.periodosVistos.${cuenta}`;

    const revisar = async () => {
      let abiertos;
      try {
        abiertos = await catalogoApi.periodosAbiertos(token);
      } catch {
        return; // sin conexión: se vuelve a intentar en la siguiente vuelta
      }
      if (!vivo) return;
      const ahora = abiertos.map((p) => ({ id: p.id, etiqueta: p.etiqueta }));
      let antes = null;
      try {
        antes = JSON.parse(localStorage.getItem(clave));
        localStorage.setItem(clave, JSON.stringify(ahora));
      } catch {
        // sin almacenamiento no hay con qué comparar: no se avisa
      }
      if (!antes) return; // primera vez de esta cuenta: solo se guarda lo que hay

      const idsAntes = new Set(antes.map((p) => p.id));
      const idsAhora = new Set(ahora.map((p) => p.id));
      const abrieron = ahora.filter((p) => !idsAntes.has(p.id));
      const cerraron = antes.filter((p) => !idsAhora.has(p.id));
      if (!abrieron.length && !cerraron.length) return;

      abrieron.forEach((p) =>
        avisar(`Se abrió el periodo ${p.etiqueta}. Ya puedes capturar.`, {
          tipo: 'exito',
          grupo: 'periodo',
          importante: true,
          accion: { texto: 'Ir al inicio', ruta: '/' },
        }),
      );
      cerraron.forEach((p) =>
        avisar(`Se cerró el periodo ${p.etiqueta}. Ya no se puede capturar ni enviar en él.`, {
          tipo: 'info',
          grupo: 'periodo',
          importante: true,
        }),
      );
      // Si ya avisamos el cierre, el Inicio no necesita repetir "No hay un periodo abierto".
      if (!ahora.length) {
        try {
          sessionStorage.setItem(claveSinPeriodo(cuenta), '1');
        } catch {
          // nada que hacer
        }
      }
      window.dispatchEvent(new CustomEvent(EVENTO_PERIODOS, { detail: abiertos }));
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
