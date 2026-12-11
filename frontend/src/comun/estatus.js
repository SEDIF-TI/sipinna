// Estatus de un registro, igual para PROESPINNA y Programa Especial
// (backend: comun/EstatusRegistro.java y comun/HistorialItem.java).

/**
 * @typedef {'BORRADOR' | 'ENVIADO' | 'EN_REVISION' | 'OBSERVADO' | 'APROBADO'} Estatus
 */

export const ESTATUS = {
  BORRADOR: { texto: 'Borrador', fondo: '#EEEEF2', color: '#45455A' },
  // Ámbar como el semáforo de las tablas: enviado = esperando revisión.
  ENVIADO: { texto: 'Enviado', fondo: '#FEF3C7', color: '#92400E' },
  // (el revisor lo ve como "Por revisar")
  EN_REVISION: { texto: 'En revisión', fondo: '#FEF3C7', color: '#92400E' },
  OBSERVADO: { texto: 'Observado', fondo: '#FDE2E1', color: '#B3261E' },
  APROBADO: { texto: 'Aprobado', fondo: '#E6F4EA', color: '#1E7B34' },
};

/** Solo se editan los borradores y lo que la revisión regresó (EstatusRegistro.esEditable). */
export const esEditable = (e) => e === 'BORRADOR' || e === 'OBSERVADO';

/** El revisor solo decide sobre lo enviado (SeguimientoService.decidir). */
export const sePuedeRevisar = (e) => e === 'ENVIADO' || e === 'EN_REVISION';

/**
 * Una línea del historial; estatusAnterior es null en la creación.
 * @typedef {Object} HistorialItem
 * @property {number} id
 * @property {Estatus | null} estatusAnterior
 * @property {Estatus} estatusNuevo
 * @property {string | null} comentario
 * @property {string} usuario
 * @property {string} fecha
 */

/** Para el revisor, ENVIADO se lee "Por revisar". */
export const textoEstatusRevisor = (e) => (e === 'ENVIADO' ? 'Por revisar' : ESTATUS[e].texto);
