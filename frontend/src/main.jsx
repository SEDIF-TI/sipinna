import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { CssBaseline, ThemeProvider } from '@mui/material';
import tema from './comun/theme';
import { AuthProvider } from './modulos/auth/AuthContext';
import AvisosDeLaCuenta from './app/AvisosDeLaCuenta';
import App from './app/App';

// "Router de datos" (createBrowserRouter): hace falta para useBlocker, que pregunta antes de salir de un
// formulario con cambios. Una sola ruta comodín: las rutas de verdad siguen en <App> con <Routes>.
const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <AuthProvider>
        <AvisosDeLaCuenta>
          <App />
        </AvisosDeLaCuenta>
      </AuthProvider>
    ),
  },
]);

// Punto de entrada: tema de MUI → rutas (URL) → sesión → avisos de esa cuenta (gotas) → la app.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={tema}>
      <CssBaseline />
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
);
