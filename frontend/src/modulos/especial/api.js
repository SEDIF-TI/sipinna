import { api } from '../../comun/api/client';
import { query } from '../../comun/api/pagina';

// Programa Especial NNA (backend: especial/). Misma lógica de estatus que PROESPINNA,
// pero se organiza por estrategia → línea de acción, y los NNA van por edad exacta (0 a 17).

/**
 * Las 3 estrategias con sus líneas de acción anidadas (GET /api/catalogos/especial/estrategias).
 * @typedef {{ id: number, clave: string, nombre: string, responsables: string }} LineaAccion
 * @typedef {{ id: number, clave: string, nombre: string, lineas: LineaAccion[] }} EstrategiaEspecial
 */

/**
 * Beneficiarios por edad exacta: la posición es la edad. mujeres[0] = niñas de 0 años … mujeres[17] = de 17.
 * @typedef {{ mujeres: number[], hombres: number[] }} BeneficiariosEdad
 */

/**
 * RegistroEspecialResponse.java
 * @typedef {Object} RegistroEspecial
 * @property {number} id
 * @property {import('../../comun/estatus').Estatus} estatus
 * @property {{ id: number, clave: string, nombre: string }} secretaria
 * @property {import('../periodo/api').Periodo} periodo
 * @property {number} mesReportado
 * @property {{ id: number, clave: string, nombre: string }} estrategia
 * @property {number} lineaAccionId
 * @property {string} lineaAccion "clave + descripción"
 * @property {string | null} dependenciaAsociada
 * @property {{ id: number, clave: string, nombre: string }[]} asociadas
 * @property {string | null} otrasAsociadas
 * @property {string} nombreActividad
 * @property {string} descripcion
 * @property {'ESTATAL' | 'MUNICIPAL'} cobertura
 * @property {{ id: number, clave: string, nombre: string }[]} municipios
 * @property {string} poblacionObjetivo
 * @property {number | null} poblacionPotencial null = "No disponible"
 * @property {number} poblacionAtendida Puede incluir adultos (madres, padres, docentes).
 * @property {string} fechaInicio AAAA-MM-DD
 * @property {string} fechaConclusion
 * @property {BeneficiariosEdad} beneficiarios
 * @property {number} totalMujeres
 * @property {number} totalHombres
 * @property {number} totalNna
 * @property {string | null} comentarios
 * @property {string} creadoPor
 * @property {string} fechaCreacion
 * @property {string | null} fechaActualizacion
 * @property {string | null} fechaEnvio
 * @property {string | null} observacion
 */

const BASE = '/api/especial/registros';
const SEGUIMIENTO = '/api/seguimiento/especial';

export const especialApi = {
  /** @returns {Promise<import('./api').EstrategiaEspecial[]>} */
  estrategias: (token) => api('/api/catalogos/especial/estrategias', { token }),

  // Captura (permiso CAPTURAR). Filtros: page, size, periodoId, estatus, estrategiaId, q
  misRegistros: (token, f = {}) => api(`${BASE}${query(f)}`, { token }),
  obtener: (token, id) => api(`${BASE}/${id}`, { token }),
  crear: (token, datos) => api(BASE, { method: 'POST', body: datos, token }),
  editar: (token, id, datos) => api(`${BASE}/${id}`, { method: 'PUT', body: datos, token }),
  eliminar: (token, id) => api(`${BASE}/${id}`, { method: 'DELETE', token }),
  /** `respuesta`: en un reenvío, lo que la capturista contesta a las observaciones (formato por punto). */
  enviar: (token, id, respuesta) =>
    api(`${BASE}/${id}/enviar`, { method: 'POST', token, body: respuesta ? { respuesta } : undefined }),
  historial: (token, id) => api(`${BASE}/${id}/historial`, { token }),
};

export const seguimientoEspecialApi = {
  // Bandeja (permiso DAR_SEGUIMIENTO). Filtros: page, size, periodoId, secretariaId, estatus, estrategiaId, q
  bandeja: (token, f = {}) => api(`${SEGUIMIENTO}/registros${query(f)}`, { token }),
  detalle: (token, id) => api(`${SEGUIMIENTO}/registros/${id}`, { token }),
  resumen: (token, f = {}) => api(`${SEGUIMIENTO}/resumen${query(f)}`, { token }),
  aprobar: (token, id, comentario) =>
    api(`${SEGUIMIENTO}/registros/${id}/aprobar`, { method: 'POST', body: { comentario }, token }),
  observar: (token, id, comentario) =>
    api(`${SEGUIMIENTO}/registros/${id}/observar`, { method: 'POST', body: { comentario }, token }),
};

export const EDADES_EXACTAS = Array.from({ length: 18 }, (_, i) => i);
export const beneficiariosVacios = () => ({ mujeres: Array(18).fill(0), hombres: Array(18).fill(0) });

const suma = (lista, desde, hasta) => lista.slice(desde, hasta + 1).reduce((t, n) => t + (n || 0), 0);

/** Los 4 grupos del formato oficial, calculados a partir de las 18 edades. */
export const gruposDeEdad = (b) => [
  { clave: 'NINAS', nombre: 'Niñas 0–11', nna: suma(b.mujeres, 0, 11) },
  { clave: 'ADOLESCENTES_MUJERES', nombre: 'Adolescentes mujeres 12–17', nna: suma(b.mujeres, 12, 17) },
  { clave: 'NINOS', nombre: 'Niños 0–11', nna: suma(b.hombres, 0, 11) },
  { clave: 'ADOLESCENTES_HOMBRES', nombre: 'Adolescentes hombres 12–17', nna: suma(b.hombres, 12, 17) },
];

export const totalEdades = (b) => suma(b.mujeres, 0, 17) + suma(b.hombres, 0, 17);
