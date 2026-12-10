import { api } from '../../comun/api/client';

// Periodos trimestrales de captura (backend: periodo/).

/**
 * @typedef {Object} Periodo
 * @property {number} id
 * @property {number} anio
 * @property {number} trimestre
 * @property {string} etiqueta
 * @property {string} fechaInicio
 * @property {string} fechaFin
 * @property {boolean} abierto
 */

/** Periodos de captura (solo SUPERADMINISTRADOR). */
export const periodosApi = {
  listar: (token) => api('/api/periodos', { token }),
  crear: (token, datos) => api('/api/periodos', { method: 'POST', body: datos, token }),
  estado: (token, id, abierto) =>
    api(`/api/periodos/${id}/estado`, {
      method: 'PATCH',
      body: { activo: abierto },
      token,
    }),
};
