import { api } from '../../comun/api/client';
import { query } from '../../comun/api/pagina';

// Endpoints del superadmin (permiso GESTIONAR_USUARIOS).
// Tipos iguales a los DTO del backend (UsuarioResponse, SecretariaResponse...).

/**
 * @typedef {Object} UsuarioAdmin
 * @property {number} id
 * @property {string} username
 * @property {string} correo
 * @property {string} rol
 * @property {number | null} secretariaId
 * @property {string | null} secretaria
 * @property {boolean} activo
 * @property {string} fechaCreacion
 * @property {string | null} ultimoAcceso
 */

/**
 * @typedef {Object} UsuarioCrear
 * @property {string} username
 * @property {string} correo
 * @property {string} password
 * @property {string} rol
 * @property {number | null} secretariaId
 */

/**
 * @typedef {Object} UsuarioEditar
 * @property {string} correo
 * @property {string} rol
 * @property {number | null} secretariaId
 */

/**
 * @typedef {Object} Secretaria
 * @property {number} id
 * @property {string} nombre
 * @property {string} siglas
 * @property {boolean} activo
 * @property {string | null} usuarioAsignado
 */

/**
 * @typedef {Object} SecretariaDatos
 * @property {string} nombre
 * @property {string} siglas
 */

/**
 * @typedef {Object} EventoAuditoria
 * @property {number} id
 * @property {string | null} usuario
 * @property {string} accion
 * @property {string | null} detalle
 * @property {string | null} ip
 * @property {string} fecha
 */

/**
 * @typedef {ParamsPagina & { q?: string; rol?: string; activo?: boolean }} FiltrosUsuarios
 */
/**
 * @typedef {ParamsPagina & { q?: string; activo?: boolean }} FiltrosSecretarias
 */
/**
 * desde / hasta: AAAA-MM-DD, inclusivas. accion: clave exacta, ej. LOGIN_FALLIDO.
 * @typedef {ParamsPagina & { usuario?: string; accion?: string; desde?: string; hasta?: string }} FiltrosAuditoria
 */

export const adminApi = {
  /** Bitácora paginada, de la más reciente a la más antigua. */
  auditoria: (token, f = {}) => api(`/api/auditoria${query(f)}`, { token }),

  roles: (token) => api('/api/roles', { token }),

  usuarios: (token, f = {}) => api(`/api/usuarios${query(f)}`, { token }),
  crearUsuario: (token, datos) => api('/api/usuarios', { method: 'POST', body: datos, token }),
  editarUsuario: (token, id, datos) => api(`/api/usuarios/${id}`, { method: 'PUT', body: datos, token }),
  estadoUsuario: (token, id, activo) =>
    api(`/api/usuarios/${id}/estado`, {
      method: 'PATCH',
      body: { activo },
      token,
    }),

  secretarias: (token, f = {}) => api(`/api/secretarias${query(f)}`, { token }),
  crearSecretaria: (token, datos) => api('/api/secretarias', { method: 'POST', body: datos, token }),
  editarSecretaria: (token, id, datos) => api(`/api/secretarias/${id}`, { method: 'PUT', body: datos, token }),
  estadoSecretaria: (token, id, activo) =>
    api(`/api/secretarias/${id}/estado`, {
      method: 'PATCH',
      body: { activo },
      token,
    }),
};
