/**
 * Ayudas compartidas por los formularios de captura.
 */

/** Mensaje general cuando faltan datos: dice cuántos y que ya lo llevamos al primero. */
export function mensajeFaltantes(errores) {
  const n = Object.keys(errores).length;
  if (n === 0) return null;
  return n === 1
    ? 'Falta 1 dato por completar. Te llevamos al campo marcado en rojo.'
    : `Faltan ${n} datos por completar. Te llevamos al primero; los demás están marcados en rojo.`;
}

/**
 * Desplaza la pantalla al primer campo con error y le pone el foco, para que el capturista no tenga que
 * buscarlo. Se llama después de marcar los errores (espera al siguiente dibujado).
 */
export function irAlPrimerError() {
  requestAnimationFrame(() => {
    const raiz = document.querySelector('main') ?? document;
    const marca = raiz.querySelector('.Mui-error, [data-error]');
    if (!marca) return;
    const campo = marca.closest('.MuiFormControl-root, [data-error]') ?? marca;
    const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    campo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'center' });
    const foco =
      campo.querySelector(
        'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), button:not([disabled])',
      ) ?? campo;
    foco.focus?.({ preventScroll: true });
  });
}

/** Años con 4 cifras: evita que el calendario acepte fechas como 20266. */
export const FECHA_MINIMA = '2020-01-01';
export const FECHA_MAXIMA = '2099-12-31';

/**
 * Teclado en las tablas de población: flechas para moverse y Enter para pasar a la siguiente casilla.
 * Cada casilla lleva data-r (renglón) y data-c (columna); el contenedor, data-rejilla y
 * data-enter = 'derecha' (sigue en el renglón) o 'abajo' (sigue en la columna).
 */
export function teclasRejilla(e) {
  const celda = e.currentTarget;
  const rejilla = celda.closest('[data-rejilla]');
  if (!rejilla) return;
  const r = Number(celda.dataset.r);
  const c = Number(celda.dataset.c);
  const buscar = (fila, col) => rejilla.querySelector(`input[data-r="${fila}"][data-c="${col}"]`);
  let destino;
  if (e.key === 'ArrowRight') destino = buscar(r, c + 1);
  else if (e.key === 'ArrowLeft') destino = buscar(r, c - 1);
  else if (e.key === 'ArrowDown') destino = buscar(r + 1, c);
  else if (e.key === 'ArrowUp') destino = buscar(r - 1, c);
  else if (e.key === 'Enter') {
    destino =
      rejilla.dataset.enter === 'abajo'
        ? (buscar(r + 1, c) ?? buscar(0, c + 1))
        : (buscar(r, c + 1) ?? buscar(r + 1, 0));
  } else return;
  e.preventDefault();
  if (destino) {
    destino.focus();
    destino.select();
  }
}

const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * Aviso (no bloquea) si las fechas de la actividad no tocan el mes que se reporta: suele ser un error de dedo.
 * Las fechas vienen como AAAA-MM-DD, así que se pueden comparar como texto.
 */
export function avisoFechasFueraDelMes(inicio, fin, anio, mes) {
  if (!inicio || !fin || !anio || !mes || fin < inicio) return null;
  const mm = String(mes).padStart(2, '0');
  const primero = `${anio}-${mm}-01`;
  const ultimo = `${anio}-${mm}-31`;
  if (inicio <= ultimo && fin >= primero) return null;
  return `Revisa las fechas: la actividad no cae en ${NOMBRES_MES[mes - 1]} de ${anio}, el mes que estás reportando. Si es correcto, puedes continuar.`;
}

/** Recuerda el último mes usado por cuenta y periodo, para proponerlo en el siguiente registro. */
export function recordarMes(cuenta, periodoId, mes) {
  if (!periodoId || !mes) return;
  try {
    localStorage.setItem(`sipinna.ultimoMes.${cuenta}.${periodoId}`, String(mes));
  } catch {
    // Sin almacenamiento: simplemente no se propone el mes.
  }
}
export function mesRecordado(cuenta, periodoId, meses) {
  try {
    const mes = Number(localStorage.getItem(`sipinna.ultimoMes.${cuenta}.${periodoId}`));
    return meses.includes(mes) ? mes : null;
  } catch {
    return null;
  }
}
