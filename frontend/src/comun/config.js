// URL base del backend Spring Boot.
// - En desarrollo se deja vacía: las llamadas van a /api/... y el proxy de Vite (vite.config.js) las manda al 8080.
// - Para publicar (npm run build), pon VITE_API_URL en un archivo .env si el backend vive en otro dominio.
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
