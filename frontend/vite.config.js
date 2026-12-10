import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Puerto 8081: es el que usa FRONTEND_URL del backend para el enlace de "recuperar contraseña".
    port: 8081,
    strictPort: true,
    // Proxy: el navegador pide /api/... a este mismo servidor (8081) y Vite lo reenvía al backend (8080).
    // Así el navegador nunca llama a otro puerto: no hay problemas de CORS ni bloqueos en desarrollo.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  preview: { port: 8081 },
});
