import { API_URL } from '../config';

/**
 * Forma de los errores que regresa el backend (ErrorResponse.java).
 * @typedef {Object} ErrorBody
 * @property {number} [status]
 * @property {string} [mensaje]
 * @property {Record<string, string> | null} [detalles]
 */

export class ApiError extends Error {
  constructor(status, mensaje, detalles = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles;
  }
}

/**
 * @typedef {Object} Opciones
 * @property {'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'} [method]
 * @property {unknown} [body]
 * @property {string | null} [token]
 */

// Se llama cuando el backend responde 401 a una petición con token
// (sesión expirada o revocada). Lo registra el AuthProvider.
let alNoAutorizado = null;
export function registrarAlNoAutorizado(fn) {
  alNoAutorizado = fn;
}

/** Tiempo máximo de espera por petición: con la red lenta, mejor avisar que dejar el botón girando. */
const SEGUNDOS_LIMITE = 20;

export async function api(ruta, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(SEGUNDOS_LIMITE * 1000),
    });
  } catch (e) {
    if (e?.name === 'TimeoutError') {
      throw new ApiError(
        0,
        method === 'GET'
          ? 'El servidor está tardando en responder. Inténtalo de nuevo en un momento.'
          : 'El servidor está tardando en responder. Tu captura sigue en pantalla; vuelve a intentarlo.',
      );
    }
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
  }

  const texto = await respuesta.text();
  let datos = null;
  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    const error = datos ?? {};
    if (respuesta.status === 401 && token) alNoAutorizado?.();
    throw new ApiError(respuesta.status, error.mensaje ?? 'Ocurrió un error inesperado.', error.detalles ?? null);
  }

  return datos;
}

/**
 * Descarga un archivo del backend (ej. el Excel de reportes) y lo guarda con `nombre`.
 * No se puede usar un <a href> normal porque la petición necesita el token en el encabezado.
 */
export async function descargar(ruta, { token, nombre }) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
  }
  if (!respuesta.ok) {
    if (respuesta.status === 401) alNoAutorizado?.();
    let mensaje = 'No se pudo descargar el archivo.';
    try {
      mensaje = (await respuesta.json()).mensaje ?? mensaje;
    } catch {
      // El cuerpo no era JSON.
    }
    throw new ApiError(respuesta.status, mensaje);
  }
  const url = URL.createObjectURL(await respuesta.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
