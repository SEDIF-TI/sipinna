import { api } from '../../comun/api/client';

// Catálogos para los selects (backend: catalogo/). Cualquier usuario con sesión.

/**
 * @typedef {Object} ItemCatalogo
 * @property {number} id
 * @property {string} clave
 * @property {string} nombre
 */

/**
 * Objetivo prioritario (1 Supervivencia … 4 Participación) con sus estrategias.
 * @typedef {Object} Objetivo
 * @property {number} id
 * @property {string} clave
 * @property {string} nombre
 * @property {string} descripcion
 * @property {ItemCatalogo[]} estrategias
 */

/**
 * Acción puntual oficial (1.1.1 … 4.6.6); nombre = descripción completa.
 * @typedef {Object} AccionPuntual
 * @property {number} id
 * @property {string} clave
 * @property {string} nombre
 * @property {number} estrategiaId
 * @property {string} estrategiaClave
 */

export const catalogoApi = {
  /** Los 4 objetivos con sus estrategias. */
  objetivos: (token) => api('/api/catalogos/objetivos', { token }),
  /** Las 145 acciones puntuales (el formulario filtra por estrategia). */
  acciones: (token) => api('/api/catalogos/acciones-puntuales', { token }),
  municipios: (token) => api('/api/catalogos/municipios', { token }),
  /** Secretarías activas (solo siglas y nombre). */
  secretarias: (token) => api('/api/catalogos/secretarias', { token }),
  periodosAbiertos: (token) => api('/api/catalogos/periodos-abiertos', { token }),
};
