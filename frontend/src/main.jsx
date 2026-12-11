import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { CssBaseline, ThemeProvider } from '@mui/material';
import tema from './comun/theme';
import { AuthProvider } from './modulos/auth/AuthContext';
import AvisosDeLaCuenta from './app/AvisosDeLaCuenta';
import App from './app/App';

// Punto de entrada: tema de MUI → rutas (URL) → sesión → avisos de esa cuenta (gotas) → la app.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={tema}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <AvisosDeLaCuenta>
            <App />
          </AvisosDeLaCuenta>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
