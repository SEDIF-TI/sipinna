// Utilidades de texto para búsquedas y selects.

/**
 * @typedef {Object} Opcion
 * @property {string} valor
 * @property {string} texto
 */

/** Quita acentos y mayúsculas: "Nutrición" = "nutricion". */
export const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** 3180 → "3,180"; vacío → "0". */
export const numero = (n) => (n ?? 0).toLocaleString('es-MX');
