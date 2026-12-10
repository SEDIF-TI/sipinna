import { api, descargar } from '../../comun/api/client';
import { query } from '../../comun/api/pagina';

// Reportes ya sumados por el backend (ReporteController). El frontend solo dibuja.
// Permiso VER_REPORTES ve todas las secretarías; CAPTURAR solo la suya.

/**
 * @typedef {Object} FiltrosReporte
 * @property {'aprobados' | 'enviados'} [alcance] Por defecto solo cuenta lo aprobado.
 * @property {number} [anio]
 * @property {number} [trimestre] 1 a 4
 * @property {number} [secretariaId]
 * @property {number} [objetivoId] Solo PROESPINNA.
 * @property {number} [estrategiaId] Solo Programa Especial.
 */

/**
 * Fila genérica de una gráfica. En municipios `nna` es null (el formato no desglosa NNA por municipio).
 * @typedef {{ id: number | null, clave: string | null, nombre: string, acciones: number, nna: number | null }} Grupo
 */

/**
 * GET /api/reportes/proespinna. "nna" son ATENCIONES, no personas únicas.
 * @typedef {Object} ReporteProespinna
 * @property {FiltrosReporte} filtros Los que el backend realmente aplicó.
 * @property {{ acciones: number, nna: number, actividades: number, secretariasQueReportaron: number, secretariasActivas: number,
 *   accionesPuntualesAtendidas: number, accionesPuntualesTotal: number, municipiosAtendidos: number, municipiosTotal: number }} resumen
 * @property {{ rango: string, mujeres: number, hombres: number }[]} poblacion
 * @property {Grupo[]} porObjetivo
 * @property {Grupo[]} porEstrategia
 * @property {{ mes: number, acciones: number, nna: number }[]} porMes
 * @property {{ id: number, nombre: string, siglas: string, aprobados: number, porRevisar: number, observados: number, borradores: number }[]} avanceSecretarias
 * @property {{ clave: string, nombre: string, atendidas: number, total: number }[]} coberturaAcciones
 * @property {Grupo[]} municipios
 * @property {Grupo[]} colaboracion
 * @property {number} otrasAsociadas
 * @property {Grupo[]} porCobertura
 */

export const reporteApi = {
  /** @returns {Promise<ReporteProespinna>} */
  proespinna: (token, f = {}) => api(`/api/reportes/proespinna${query(f)}`, { token }),
  /** Descarga el formato oficial en Excel con los mismos filtros. */
  excelProespinna: (token, f = {}) =>
    descargar(`/api/reportes/proespinna/excel${query(f)}`, {
      token,
      nombre: `PROESPINNA_${f.anio ?? 'todos'}${f.trimestre ? `_T${f.trimestre}` : ''}_${f.alcance ?? 'aprobados'}.xlsx`,
    }),

  /** GET /api/reportes/especial (mismos filtros, pero con estrategiaId en lugar de objetivoId). */
  especial: (token, f = {}) => api(`/api/reportes/especial${query(f)}`, { token }),
  excelEspecial: (token, f = {}) =>
    descargar(`/api/reportes/especial/excel${query(f)}`, {
      token,
      nombre: `Programa_Especial_NNA_${f.anio ?? 'todos'}${f.trimestre ? `_T${f.trimestre}` : ''}_${f.alcance ?? 'aprobados'}.xlsx`,
    }),
};
