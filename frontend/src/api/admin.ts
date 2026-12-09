import { api } from './client';
import { Pagina, ParamsPagina, query } from './pagina';

// Endpoints del superadmin (permiso GESTIONAR_USUARIOS).
// Tipos iguales a los DTO del backend (UsuarioResponse, SecretariaResponse...).

export type UsuarioAdmin = {
  id: number;
  username: string;
  correo: string;
  rol: string;
  secretariaId: number | null;
  secretaria: string | null;
  activo: boolean;
  fechaCreacion: string;
  ultimoAcceso: string | null;
};

export type UsuarioCrear = {
  username: string;
  correo: string;
  password: string;
  rol: string;
  secretariaId: number | null;
};

export type UsuarioEditar = {
  correo: string;
  rol: string;
  secretariaId: number | null;
};

export type Secretaria = {
  id: number;
  nombre: string;
  siglas: string;
  activo: boolean;
  usuarioAsignado: string | null;
};

export type SecretariaDatos = { nombre: string; siglas: string };

export type EventoAuditoria = {
  id: number;
  usuario: string | null;
  accion: string;
  detalle: string | null;
  ip: string | null;
  fecha: string;
};

export type FiltrosUsuarios = ParamsPagina & { q?: string; rol?: string; activo?: boolean };
export type FiltrosSecretarias = ParamsPagina & { q?: string; activo?: boolean };
/** desde / hasta: AAAA-MM-DD, inclusivas. accion: clave exacta, ej. LOGIN_FALLIDO. */
export type FiltrosAuditoria = ParamsPagina & { usuario?: string; accion?: string; desde?: string; hasta?: string };

export const adminApi = {
  /** Bitácora paginada, de la más reciente a la más antigua. */
  auditoria: (token: string, f: FiltrosAuditoria = {}) =>
    api<Pagina<EventoAuditoria>>(`/api/auditoria${query(f)}`, { token }),

  roles: (token: string) => api<string[]>('/api/roles', { token }),

  usuarios: (token: string, f: FiltrosUsuarios = {}) => api<Pagina<UsuarioAdmin>>(`/api/usuarios${query(f)}`, { token }),
  crearUsuario: (token: string, datos: UsuarioCrear) =>
    api<UsuarioAdmin>('/api/usuarios', { method: 'POST', body: datos, token }),
  editarUsuario: (token: string, id: number, datos: UsuarioEditar) =>
    api<UsuarioAdmin>(`/api/usuarios/${id}`, { method: 'PUT', body: datos, token }),
  estadoUsuario: (token: string, id: number, activo: boolean) =>
    api<UsuarioAdmin>(`/api/usuarios/${id}/estado`, { method: 'PATCH', body: { activo }, token }),

  secretarias: (token: string, f: FiltrosSecretarias = {}) =>
    api<Pagina<Secretaria>>(`/api/secretarias${query(f)}`, { token }),
  crearSecretaria: (token: string, datos: SecretariaDatos) =>
    api<Secretaria>('/api/secretarias', { method: 'POST', body: datos, token }),
  editarSecretaria: (token: string, id: number, datos: SecretariaDatos) =>
    api<Secretaria>(`/api/secretarias/${id}`, { method: 'PUT', body: datos, token }),
  estadoSecretaria: (token: string, id: number, activo: boolean) =>
    api<Secretaria>(`/api/secretarias/${id}/estado`, { method: 'PATCH', body: { activo }, token }),
};

/** "2026-11-27T00:47:06.37" → "27/11/2026 00:47" */
export function formatearFecha(iso: string | null): string {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}
