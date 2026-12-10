/**
 * POST /api/auth/login
 * @typedef {Object} LoginResponse
 * @property {string} token
 * @property {string} tipo
 * @property {number} expiraEnSegundos
 * @property {number} id
 * @property {string} username
 * @property {string} rol
 * @property {string[]} permisos
 */

/**
 * GET /api/auth/me
 * @typedef {Object} Usuario
 * @property {number} id
 * @property {string} username
 * @property {string} correo
 * @property {string} rol
 * @property {string | null} secretaria
 * @property {string[]} permisos
 */

/**
 * GET /api/panel/menu
 * @typedef {Object} MenuResponse
 * @property {string} usuario
 * @property {Modulo[]} modulos
 */

/**
 * @typedef {'captura' | 'consulta' | 'seguimiento' | 'reportes' | 'usuarios'} Modulo
 */

export const ROLES = {
  SUPERADMINISTRADOR: 'SUPERADMINISTRADOR',
  ADMINISTRADOR: 'ADMINISTRADOR',
  USUARIO: 'USUARIO',
};

export function nombreDelRol(rol) {
  switch (rol) {
    case ROLES.SUPERADMINISTRADOR:
      return 'Superadministrador';
    case ROLES.ADMINISTRADOR:
      return 'Administrador';
    case ROLES.USUARIO:
      return 'Capturista';
    default:
      return rol;
  }
}

/** El capturista ve su propio inicio; los demás roles ven el del administrador. */
export function esCapturista(rol) {
  return rol === ROLES.USUARIO;
}
