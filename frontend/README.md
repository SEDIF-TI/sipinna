# SIPINNA — Frontend (React + Material UI)

Aplicación web en **React 19 + Vite + Material UI 9**, en JavaScript. Se conecta al backend Spring Boot de `gob.mx/`.

## Cómo correrlo

```bash
npm install
npm run dev        # http://localhost:8081
npm run lint       # revisa el código antes de hacer commit
npm run build      # versión final en dist/
```

- Corre en el puerto **8081** porque es el que el backend ya permite en `CORS_ALLOWED_ORIGINS` y el que usa
  `FRONTEND_URL` para el enlace de "¿Olvidaste tu contraseña?".
- **Proxy de desarrollo:** el frontend llama a `/api/...` en su propio puerto y Vite lo reenvía a `http://localhost:8080`
  (ver `vite.config.js`). Por eso en desarrollo no hace falta configurar CORS ni ninguna URL.
- Para publicar, si el backend vive en otro dominio, pon `VITE_API_URL` en un archivo `.env` (ver `.env.example`).

## Estructura: una carpeta por módulo, igual que el backend

```
src/
├── main.jsx             Punto de entrada: tema de MUI → rutas → sesión → App
├── app/                 Rutas (App.jsx), menú lateral y barra superior (AppLayout.jsx)
├── assets/              Logos institucionales e isotipo SIPINNA
├── comun/               Lo que usan todos los módulos (backend: comun/)
│   ├── api/             client.js (fetch + token + errores + descargas) y pagina.js
│   ├── componentes/     Encabezado, Tabla, Selector, Dialogo, Opciones… (hechos con MUI)
│   ├── hooks/           usePaginado
│   ├── estatus.js       BORRADOR, ENVIADO, OBSERVADO… y sus colores
│   ├── fechas.js        Formatos de fecha
│   └── theme.js         Colores institucionales, tipografía y estilos de MUI
└── modulos/
    ├── auth/            Login, recuperar y restablecer contraseña, sesión (AuthContext)
    ├── catalogo/        Objetivos, acciones puntuales, municipios, secretarías
    ├── inicio/          Inicio del capturista y del administrador
    ├── proespinna/      Captura, consulta y seguimiento del formato PROESPINNA
    ├── periodo/         Abrir y cerrar trimestres (administrador y superadministrador)
    ├── reporte/         Reportes con gráficas y descarga del Excel oficial
    └── usuario/         Usuarios, secretarías y auditoría
```

Regla: cada módulo tiene su `api.js` con las llamadas a su parte del backend, y sus pantallas junto a él.
Si algo lo usan dos o más módulos, va en `comun/`.

## URLs

| URL | Pantalla |
|---|---|
| `/login`, `/recuperar`, `/restablecer-password?token=…` | Públicas |
| `/` | Inicio (según el rol) |
| `/captura`, `/captura/nuevo`, `/captura/:id` | Captura PROESPINNA |
| `/consulta`, `/consulta/:id` | Consulta |
| `/seguimiento`, `/seguimiento/:id` | Revisión |
| `/reportes`, `/periodos`, `/usuarios?pestana=auditoria` | Administración |

## Tipos

No usa TypeScript. Las formas de los datos que manda el backend están documentadas con comentarios JSDoc
(`@typedef`, `@property`) en cada `api.js`; VS Code las lee y autocompleta.
