// La sesión (token + vencimiento) se guarda en localStorage para que sobreviva
// a una recarga de la página. Se borra al cerrar sesión o cuando vence.

const CLAVE = 'sipinna.sesion';

/**
 * @typedef {Object} SesionGuardada
 * @property {string} token
 * @property {number} expiraEn Fecha de expiración en milisegundos (Date.now()).
 */

/** @returns {SesionGuardada | null} */
export function leerSesion() {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto) return null;
    const sesion = JSON.parse(texto);
    if (!sesion.token || !sesion.expiraEn) return null;
    return sesion;
  } catch {
    return null;
  }
}

/** @param {SesionGuardada} sesion */
export function guardarSesion(sesion) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
  } catch {
    // Si el navegador no deja guardar, la sesión sigue en memoria hasta recargar.
  }
}

export function borrarSesion() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Nada que hacer.
  }
}
