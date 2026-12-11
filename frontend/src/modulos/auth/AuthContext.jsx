import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, registrarAlNoAutorizado } from '../../comun/api/client';
import { borrarSesion, guardarSesion, leerSesion } from './tokenStorage';

/**
 * Estado de la sesión. Solo uno a la vez:
 * - cargando:    al abrir la app, mientras se revisa la sesión guardada.
 * - sinSesion:   hay que iniciar sesión (aviso = por qué se cerró, si aplica).
 * - sinConexion: hay sesión guardada pero el servidor no responde; se reintenta.
 * - conSesion:   sesión válida con su usuario y los módulos del menú.
 * @typedef {{ tipo: 'cargando' }
 *   | { tipo: 'sinSesion', aviso: string | null }
 *   | { tipo: 'sinConexion' }
 *   | { tipo: 'conSesion', token: string, expiraEn: number, usuario: Usuario, modulos: Modulo[] }} Estado
 */

/**
 * @typedef {Object} AuthValor
 * @property {Estado} estado
 * @property {(identificador: string, password: string) => Promise<void>} iniciarSesion
 * @property {() => Promise<void>} cerrarSesion
 * @property {(actual: string, nueva: string) => Promise<void>} cambiarPassword Guarda el token nuevo que regresa el backend.
 * @property {() => void} reintentar Vuelve a intentar recuperar la sesión guardada.
 */

const SEGUNDOS_REINTENTO = 5;

const AuthContext = createContext(null);

async function cargarPerfil(token) {
  const [usuario, menu] = await Promise.all([api('/api/auth/me', { token }), api('/api/panel/menu', { token })]);
  return { usuario, modulos: menu.modulos };
}

export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ tipo: 'cargando' });
  // Cada cambio vuelve a intentar recuperar la sesión; null = ya no hay que intentarlo.
  const [intento, setIntento] = useState(0);
  const temporizador = useRef(null);

  const limpiarTemporizador = () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = null;
  };

  const terminarSesion = useCallback(async (aviso) => {
    limpiarTemporizador();
    borrarSesion();
    setEstado({ tipo: 'sinSesion', aviso });
  }, []);

  // Cierra la sesión sola cuando el token vence.
  const programarExpiracion = useCallback(
    (expiraEn) => {
      limpiarTemporizador();
      const restante = expiraEn - Date.now();
      // setTimeout no admite más de ~24 días; el token dura minutos u horas.
      temporizador.current = setTimeout(
        () => terminarSesion('Tu sesión expiró. Vuelve a iniciar sesión.'),
        Math.max(0, Math.min(restante, 2_147_000_000)),
      );
    },
    [terminarSesion],
  );

  // Si cualquier petición con token regresa 401, la sesión ya no sirve.
  useEffect(() => {
    registrarAlNoAutorizado(() => {
      terminarSesion('Tu sesión expiró. Vuelve a iniciar sesión.');
    });
    return () => registrarAlNoAutorizado(null);
  }, [terminarSesion]);

  // Al abrir la app, recupera la sesión guardada si sigue vigente.
  // Solo se borra si venció o si el backend la rechaza (401), no por fallas de red.
  useEffect(() => {
    if (intento === null) return;
    let cancelado = false;
    let espera = null;
    (async () => {
      const guardada = leerSesion();
      if (cancelado) return;
      if (!guardada || guardada.expiraEn <= Date.now()) {
        await terminarSesion(guardada ? 'Tu sesión expiró. Vuelve a iniciar sesión.' : null);
        return;
      }
      try {
        const perfil = await cargarPerfil(guardada.token);
        if (cancelado) return;
        setEstado({ tipo: 'conSesion', token: guardada.token, expiraEn: guardada.expiraEn, ...perfil });
        programarExpiracion(guardada.expiraEn);
      } catch (e) {
        // Con 401, registrarAlNoAutorizado ya cerró la sesión.
        if (cancelado || (e instanceof ApiError && e.status === 401)) return;
        setEstado({ tipo: 'sinConexion' });
        espera = setTimeout(() => setIntento((n) => (n === null ? null : n + 1)), SEGUNDOS_REINTENTO * 1000);
      }
    })();
    return () => {
      cancelado = true;
      if (espera) clearTimeout(espera);
    };
  }, [intento, programarExpiracion, terminarSesion]);

  useEffect(() => limpiarTemporizador, []);

  const iniciarSesion = useCallback(
    async (identificador, password) => {
      const respuesta = await api('/api/auth/login', {
        method: 'POST',
        body: { identificador, password },
      });
      const expiraEn = Date.now() + respuesta.expiraEnSegundos * 1000;
      const perfil = await cargarPerfil(respuesta.token);
      guardarSesion({ token: respuesta.token, expiraEn });
      setEstado({ tipo: 'conSesion', token: respuesta.token, expiraEn, ...perfil });
      programarExpiracion(expiraEn);
    },
    [programarExpiracion],
  );

  /**
   * POST /api/auth/cambiar-password. El backend invalida el token anterior y responde
   * con uno NUEVO (como el login): se guarda y la sesión sigue abierta en este equipo.
   */
  const cambiarPassword = useCallback(
    async (passwordActual, nuevaPassword) => {
      if (estado.tipo !== 'conSesion') return;
      const respuesta = await api('/api/auth/cambiar-password', {
        method: 'POST',
        body: { passwordActual, nuevaPassword },
        token: estado.token,
      });
      const expiraEn = Date.now() + respuesta.expiraEnSegundos * 1000;
      guardarSesion({ token: respuesta.token, expiraEn });
      setEstado((e) => (e.tipo === 'conSesion' ? { ...e, token: respuesta.token, expiraEn } : e));
      programarExpiracion(expiraEn);
    },
    [estado, programarExpiracion],
  );

  const reintentar = useCallback(() => setIntento((n) => (n === null ? null : n + 1)), []);

  const cerrarSesion = useCallback(async () => {
    setIntento(null); // detiene los reintentos, si los hay
    if (estado.tipo === 'conSesion') {
      try {
        await api('/api/auth/logout', { method: 'POST', token: estado.token });
      } catch {
        // Aunque falle la red, la sesión se cierra en este dispositivo.
      }
    }
    await terminarSesion(null);
  }, [estado, terminarSesion]);

  const valor = useMemo(
    () => ({ estado, iniciarSesion, cerrarSesion, cambiarPassword, reintentar }),
    [estado, iniciarSesion, cerrarSesion, cambiarPassword, reintentar],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const valor = useContext(AuthContext);
  if (!valor) throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  return valor;
}

/** Atajo para pantallas que solo se muestran con sesión iniciada. */
export function useSesion() {
  const { estado, cerrarSesion } = useAuth();
  if (estado.tipo !== 'conSesion') {
    throw new Error('useSesion requiere una sesión iniciada.');
  }
  return { ...estado, cerrarSesion };
}
