import { api } from '../../comun/api/client';
import { query } from '../../comun/api/pagina';

// Formato PROESPINNA (permiso CAPTURAR) y su seguimiento (DAR_SEGUIMIENTO).
// Tipos iguales a los DTO del backend.

/**
 * @typedef {Object} Beneficiarios
 * @property {number} ninas0a5
 * @property {number} ninas6a8
 * @property {number} ninas9a11
 * @property {number} adolescentesMujeres12a14
 * @property {number} adolescentesMujeres15a17
 * @property {number} ninos0a5
 * @property {number} ninos6a8
 * @property {number} ninos9a11
 * @property {number} adolescentesHombres12a14
 * @property {number} adolescentesHombres15a17
 */

/**
 * @typedef {'ESTATAL' | 'MUNICIPAL'} Cobertura
 */

/**
 * @typedef {Object} Registro
 * @property {number} id
 * @property {Estatus} estatus
 * @property {ItemCatalogo} secretaria
 * @property {Periodo} periodo
 * @property {number | null} mesReportado 1 a 12; null en registros anteriores al formato 2026.
 * @property {ItemCatalogo | null} objetivo
 * @property {ItemCatalogo} estrategia
 * @property {number | null} accionPuntualId null en registros anteriores al catálogo de acciones.
 * @property {string} accionPuntual "clave + descripción" de la acción puntual.
 * @property {string | null} dependenciaAsociada Texto legible: asociadas del catálogo + "Otros"; null = no aplica.
 * @property {ItemCatalogo[]} asociadas
 * @property {string | null} otrasAsociadas
 * @property {string} nombreActividad
 * @property {string} descripcion
 * @property {number} numeroActividades
 * @property {Cobertura} cobertura
 * @property {ItemCatalogo[]} municipios
 * @property {string} fechaInicio AAAA-MM-DD
 * @property {string} fechaConclusion
 * @property {Beneficiarios} beneficiarios
 * @property {number} totalNna
 * @property {string | null} comentarios
 * @property {string} creadoPor
 * @property {string} fechaCreacion
 * @property {string | null} fechaActualizacion
 * @property {string | null} fechaEnvio
 * @property {string | null} observacion Último comentario del revisor cuando el registro está OBSERVADO.
 */

/**
 * @typedef {Object} RegistroDatos
 * @property {number} periodoId
 * @property {number} mesReportado
 * @property {number} estrategiaId
 * @property {number} accionPuntualId
 * @property {number[]} asociadaIds Vacío = "No aplica".
 * @property {string | null} otrasAsociadas
 * @property {string} nombreActividad
 * @property {string} descripcion
 * @property {number} numeroActividades
 * @property {Cobertura} cobertura
 * @property {number[]} municipioIds
 * @property {string} fechaInicio
 * @property {string} fechaConclusion
 * @property {Beneficiarios} beneficiarios
 * @property {string | null} comentarios
 */

/**
 * Filtros de mis registros y de la bandeja. q busca en nombre, descripción y acción puntual.
 * @typedef {ParamsPagina & { periodoId?: number; estatus?: Estatus; q?: string; secretariaId?: number; }} FiltrosRegistros
 */

const BASE = '/api/proespinna/registros';

export const proespinnaApi = {
  misRegistros: (token, f = {}) => api(`${BASE}${query(f)}`, { token }),
  obtener: (token, id) => api(`${BASE}/${id}`, { token }),
  crear: (token, datos) => api(BASE, { method: 'POST', body: datos, token }),
  editar: (token, id, datos) => api(`${BASE}/${id}`, { method: 'PUT', body: datos, token }),
  eliminar: (token, id) => api(`${BASE}/${id}`, { method: 'DELETE', token }),
  /** Envía un BORRADOR o reenvía un OBSERVADO ya corregido. */
  /** `respuesta`: en un reenvío, lo que la capturista contesta a las observaciones (formato por punto). */
  enviar: (token, id, respuesta) =>
    api(`${BASE}/${id}/enviar`, { method: 'POST', token, body: respuesta ? { respuesta } : undefined }),
  historial: (token, id) => api(`${BASE}/${id}/historial`, { token }),
};

/**
 * Bandeja de revisión (permiso DAR_SEGUIMIENTO: administrador y superadmin).
 * @typedef {Object} DetalleSeguimiento
 * @property {Registro} registro
 * @property {HistorialItem[]} historial
 */
/**
 * @typedef {Object} ResumenSeguimiento
 * @property {number} porRevisar
 * @property {number} observados
 * @property {number} aprobados
 * @property {number} borradores
 * @property {number} total
 */

export const seguimientoApi = {
  /** Registros enviados de todas las secretarías (sin borradores), los más recientes primero. */
  bandeja: (token, f = {}) => api(`/api/seguimiento/registros${query(f)}`, { token }),
  detalle: (token, id) => api(`/api/seguimiento/registros/${id}`, { token }),
  resumen: (token, f = {}) => api(`/api/seguimiento/resumen${query(f)}`, { token }),
  aprobar: (token, id, comentario) =>
    api(`/api/seguimiento/registros/${id}/aprobar`, {
      method: 'POST',
      body: { comentario },
      token,
    }),
  observar: (token, id, comentario) =>
    api(`/api/seguimiento/registros/${id}/observar`, {
      method: 'POST',
      body: { comentario },
      token,
    }),
};

export const BENEFICIARIOS_VACIOS = {
  ninas0a5: 0,
  ninas6a8: 0,
  ninas9a11: 0,
  adolescentesMujeres12a14: 0,
  adolescentesMujeres15a17: 0,
  ninos0a5: 0,
  ninos6a8: 0,
  ninos9a11: 0,
  adolescentesHombres12a14: 0,
  adolescentesHombres15a17: 0,
};

/** Los 3 meses del trimestre: T1 = 1-3, T2 = 4-6, T3 = 7-9, T4 = 10-12. */
export const mesesDelTrimestre = (trimestre) => [0, 1, 2].map((i) => (trimestre - 1) * 3 + 1 + i);

export const EDADES = ['0 a 5', '6 a 8', '9 a 11', '12 a 14', '15 a 17'];

/** Filas de la tabla de población: mismas claves que BeneficiariosDto, en orden de edad. */
export const FILAS_BENEFICIARIOS = [
  {
    titulo: 'Mujeres',
    sexo: 'Niñas y adolescentes mujeres',
    claves: ['ninas0a5', 'ninas6a8', 'ninas9a11', 'adolescentesMujeres12a14', 'adolescentesMujeres15a17'],
  },
  {
    titulo: 'Hombres',
    sexo: 'Niños y adolescentes hombres',
    claves: ['ninos0a5', 'ninos6a8', 'ninos9a11', 'adolescentesHombres12a14', 'adolescentesHombres15a17'],
  },
];

export const totalBeneficiarios = (b) => Object.values(b).reduce((t, n) => t + (Number.isFinite(n) ? n : 0), 0);
