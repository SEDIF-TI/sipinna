# SIPINNA · API del backend

Referencia para el frontend. Base local: `http://localhost:8080`. Todas las rutas empiezan con `/api`, excepto `/actuator/health`.

## Reglas generales

- **Sesión:** después del login, cada llamada lleva el encabezado `Authorization: Bearer <token>`. El token dura `JWT_EXPIRATION_MINUTES` (60 por defecto).
- **Permisos:** cada ruta indica el permiso que pide. Sin sesión responde **401**; con sesión pero sin permiso, **403**.
- **Roles:**

  | Rol | Permisos | Qué hace |
  |---|---|---|
  | `ADMINISTRADOR` | `CONSULTAR`, `DAR_SEGUIMIENTO`, `VER_REPORTES`, `GESTIONAR_USUARIOS`, `GESTIONAR_PERIODOS` | Opera todo: revisa (aprueba u observa), reportes, usuarios, secretarías, periodos y auditoría |
  | `SUPERADMINISTRADOR` | Los mismos del administrador **+ `SUPERVISAR`** | Lo mismo que el administrador y, además, **monitorea las capturas**: en seguimiento ve también los **borradores** de todas las dependencias (filtro `estatus=BORRADOR`) |
  | `USUARIO` (capturista) | `CAPTURAR`, `CONSULTAR` | Captura y consulta lo de su dependencia |

  El frontend debe decidir qué mostrar con los **permisos** (vienen en el login y en `/api/auth/me`) o con `/api/panel/menu`, no con el nombre del rol. `soloLectura: true` en el menú significa "solo puede ver" (tiene `SUPERVISAR` pero ningún permiso para operar); con los roles actuales nadie queda así, pero el frontend debe respetarlo escondiendo los botones de crear, editar, aprobar, etc.
- **Fechas:** formato `AAAA-MM-DD` (`2026-11-03`).
- **Errores:** todos tienen la misma forma. El frontend muestra `mensaje` y, si existe, `detalles` campo por campo.

```json
{ "status": 400, "error": "Bad Request", "mensaje": "Datos incompletos o inválidos",
  "ruta": "/api/especial/registros", "fecha": "2026-12-09T14:30:00",
  "detalles": { "nombreActividad": "El nombre del programa o actividad es obligatorio" } }
```

- **Listas paginadas:** aceptan `page` (empieza en 0), `size` (máximo 100) y `sort=campo,asc|desc`. Ordenar por un campo no permitido da 400. Responden:

```json
{ "content": [ ... ], "page": { "size": 10, "number": 0, "totalElements": 42, "totalPages": 5 } }
```

- **Estatus de un registro:** `BORRADOR` → `ENVIADO` → `APROBADO`, u `OBSERVADO` cuando el revisor lo devuelve. Un observado se corrige y se reenvía.
- **Quién observó (en cualquier registro de las listas, PROESPINNA y Especial, tanto "Mis registros" como la bandeja de revisión):**
  - `observacion`: el comentario, solo mientras el registro está `OBSERVADO`.
  - `observadoPor`: usuario del administrador que hizo la **última** observación (ej. `"admin"`). Se conserva después de corregir y reenviar.
  - `fechaObservacion`: cuándo la hizo.
  - Si el registro nunca se observó, `observadoPor` y `fechaObservacion` vienen en `null`.

---

## 1. Sesión y contraseñas · `/api/auth`

| Método | Ruta | Permiso | Cuerpo | Respuesta |
|---|---|---|---|---|
| POST | `/api/auth/login` | público | `{ identificador, password }`. `identificador` = usuario o correo | `{ token, tipo, expiraEnSegundos, id, username, rol, permisos[], debeCambiarPassword }` |
| POST | `/api/auth/renovar` | sesión (token **vigente**) | — | igual que el login, con un token **nuevo** y otros `expiraEnSegundos`. El token anterior queda revocado. Con un token ya vencido: 401 (volver a iniciar sesión) |
| GET | `/api/auth/me` | sesión | — | datos del usuario actual, incluido `programas`: `["PROESPINNA","ESPECIAL"]` (los programas en que su dependencia puede capturar; el menú muestra solo esos) y `debeCambiarPassword` |
| POST | `/api/auth/logout` | sesión | — | `{ mensaje }`. El token queda revocado |
| POST | `/api/auth/cambiar-password` | sesión | `{ passwordActual, nuevaPassword }` (8 a 72 caracteres) | igual que el login. **Guardar el token nuevo**: los anteriores dejan de servir |
| POST | `/api/auth/forgot-password` | público | `{ correo }` | `{ mensaje }`, siempre el mismo exista o no el correo |
| POST | `/api/auth/reset-password` | público | `{ token, nuevaPassword }` | `{ mensaje }` |

**Renovar la sesión:** el frontend sabe cuándo vence el token (`expiraEnSegundos`). Unos 5 minutos antes llama a `/renovar` y guarda el token nuevo; si el usuario está inactivo, conviene preguntarle si quiere seguir conectado.

**Primer ingreso:** cuando el administrador crea un usuario, este queda con `debeCambiarPassword: true` (los usuarios que ya existían no). Mientras siga así, el backend solo le permite `/me`, `/cambiar-password`, `/renovar` y `/logout`; cualquier otra ruta responde **403** con `"codigo": "CAMBIO_PASSWORD_REQUERIDO"`. El frontend debe mandarlo directo a "Cambiar contraseña". Al cambiarla (o restablecerla por correo) queda en `false`.

El enlace de recuperación lleva a `FRONTEND_URL/restablecer-password?token=...`. La pantalla toma el `token` de la URL y lo manda a `reset-password`. El enlace vale `RECUPERACION_MINUTOS` (15) y sirve una sola vez. Sin SMTP configurado, el enlace sale en el log del backend.

### Panel · `/api/panel`

| Método | Ruta | Permiso | Para qué |
|---|---|---|---|
| GET | `/api/panel/menu` | sesión | `{ usuario, modulos, soloLectura }`. Módulos posibles: `captura`, `consulta`, `seguimiento`, `reportes`, `usuarios`, `periodos` |
| GET | `/api/panel/captura` · `/consulta` · `/seguimiento` · `/reportes` · `/usuarios` | CAPTURAR · CONSULTAR · DAR_SEGUIMIENTO · VER_REPORTES · GESTIONAR_USUARIOS | comprobar si el usuario puede entrar a esa sección |

---

## 2. Catálogos (cualquier sesión)

| Método | Ruta | Parámetros | Devuelve |
|---|---|---|---|
| GET | `/api/catalogos/periodos-abiertos` | — | trimestres donde se puede capturar |
| GET | `/api/catalogos/secretarias` | `programa` (`PROESPINNA` o `ESPECIAL`; opcional) | dependencias activas. Para el combo de "asociadas" de cada formulario, manda el `programa`: así salen solo las de esa lista oficial |
| GET | `/api/catalogos/municipios` | — | los 217 municipios de Puebla |
| GET | `/api/catalogos/objetivos` | — | objetivos PROESPINNA |
| GET | `/api/catalogos/estrategias` | `programa` (por defecto `PROESPINNA`) | estrategias |
| GET | `/api/catalogos/acciones-puntuales` | `estrategiaId` (opcional) | acciones puntuales PROESPINNA |
| GET | `/api/catalogos/especial/estrategias` | — | las 3 estrategias del Programa Especial, cada una con sus líneas de acción (`lineas`) |

---

## Participación por programa

Cada dependencia captura **solo** en los programas de su lista oficial. PROESPINNA tiene 15 dependencias y el Programa Especial, 12. Si una dependencia intenta capturar en un programa que no le corresponde, recibe **403** con el mensaje "… no participa en …". Las asociadas también deben pertenecer al mismo programa; una organización externa va en "Otros" (`otrasAsociadas`).

## 3. PROESPINNA

### Captura (capturista) · permiso `CAPTURAR`

Siempre trabaja con los registros de **su** dependencia. La dependencia no se manda: sale de la cuenta.

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/proespinna/registros` | paginado. Filtros: `periodoId`, `estatus`, `q` (texto) |
| GET | `/api/proespinna/registros/{id}` | — |
| POST | `/api/proespinna/registros` | crea un borrador (201). **Solo `nombreActividad` es obligatorio**; sin `periodoId` usa el trimestre abierto |
| PUT | `/api/proespinna/registros/{id}` | solo en BORRADOR u OBSERVADO |
| DELETE | `/api/proespinna/registros/{id}` | solo en BORRADOR (204) |
| GET | `/api/proespinna/registros/{id}/historial` | quién cambió el estatus, cuándo y el comentario |
| POST | `/api/proespinna/registros/{id}/enviar` | exige que todo esté completo y lo manda a revisión |

**Borradores a medias.** Al guardar (POST o PUT) solo es obligatorio el nombre de la actividad; lo que sí se escriba se valida (catálogos, mes dentro del trimestre, fechas en orden, sin negativos). PUT reemplaza todo el formulario: lo que no se manda queda vacío. Al **enviar**, si falta algo responde **400** con todo lo que falta en `detalles`, y el registro sigue en borrador:

```json
{ "status": 400, "mensaje": "Completa el registro antes de enviarlo",
  "detalles": { "mesReportado": "El mes reportado es obligatorio",
                "estrategiaId": "La estrategia es obligatoria",
                "beneficiarios": "Registra al menos una niña, niño o adolescente beneficiado" } }
```

Cuerpo de crear y editar:

```json
{
  "periodoId": 1, "mesReportado": 11, "estrategiaId": 3, "accionPuntualId": 12,
  "asociadaIds": [4, 9], "otrasAsociadas": "texto libre opcional",
  "nombreActividad": "Taller", "descripcion": "...", "numeroActividades": 2,
  "cobertura": "MUNICIPAL", "municipioIds": [1, 6],
  "fechaInicio": "2026-11-03", "fechaConclusion": "2026-11-28",
  "beneficiarios": {
    "ninas0a5": 0, "ninas6a8": 0, "ninas9a11": 0,
    "adolescentesMujeres12a14": 0, "adolescentesMujeres15a17": 0,
    "ninos0a5": 0, "ninos6a8": 0, "ninos9a11": 0,
    "adolescentesHombres12a14": 0, "adolescentesHombres15a17": 0
  },
  "comentarios": "opcional"
}
```

`mesReportado` debe caer dentro del trimestre del periodo. `municipioIds` solo aplica cuando `cobertura` es `MUNICIPAL`.

### Revisión (Ejecutiva) · consultar: `DAR_SEGUIMIENTO` o `SUPERVISAR` · aprobar u observar: solo `DAR_SEGUIMIENTO`

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/seguimiento/registros` | bandeja paginada, sin borradores (el superadministrador **sí** ve borradores, también con `estatus=BORRADOR`). Filtros: `periodoId`, `secretariaId`, `estatus`, `q` |
| GET | `/api/seguimiento/registros/{id}` | detalle con historial |
| GET | `/api/seguimiento/resumen` | conteo por estatus. Filtro: `periodoId` |
| POST | `/api/seguimiento/registros/{id}/aprobar` | cuerpo opcional `{ comentario }` |
| POST | `/api/seguimiento/registros/{id}/observar` | `{ comentario }` con el motivo |

---

## 4. Programa Especial NNA

Mismas reglas y mismos estatus que PROESPINNA. Cambia el formulario: estrategia, línea de acción, poblaciones y edades de 0 a 17 años.

### Captura · permiso `CAPTURAR`

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/especial/registros` | paginado. Filtros: `periodoId`, `estatus`, `estrategiaId`, `q` |
| GET · PUT · DELETE | `/api/especial/registros/{id}` | igual que PROESPINNA |
| POST | `/api/especial/registros` | crea un borrador (201). Igual que PROESPINNA: **solo `nombreActividad` es obligatorio** |
| GET | `/api/especial/registros/{id}/historial` | — |
| POST | `/api/especial/registros/{id}/enviar` | exige que todo esté completo (además: `lineaAccionId`, `poblacionObjetivo` y `poblacionAtendida`); si falta algo, 400 con `detalles` |

```json
{
  "periodoId": 1, "mesReportado": 11, "estrategiaId": 1, "lineaAccionId": 6,
  "asociadaIds": [], "otrasAsociadas": null,
  "nombreActividad": "Consulta general", "descripcion": "...",
  "cobertura": "ESTATAL", "municipioIds": [],
  "poblacionObjetivo": "Niñas, niños y adolescentes",
  "poblacionPotencial": null, "poblacionAtendida": 25,
  "fechaInicio": "2026-11-03", "fechaConclusion": "2026-11-28",
  "beneficiarios": {
    "mujeres": [0,0,0,0,0,0,0,0,0,0,0,2,3,0,0,0,0,0],
    "hombres": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4]
  },
  "comentarios": null
}
```

- `beneficiarios.mujeres` y `beneficiarios.hombres` tienen **18 números cada uno**: la posición es la edad (posición 0 = 0 años … posición 17 = 17 años). En el ejemplo: 2 niñas de 11 años, 3 adolescentes de 12 y 4 adolescentes hombres de 17.
- `poblacionPotencial: null` significa "No disponible".
- La línea de acción debe pertenecer a la estrategia elegida.

### Revisión · consultar: `DAR_SEGUIMIENTO` o `SUPERVISAR` (este último ve también borradores) · aprobar u observar: solo `DAR_SEGUIMIENTO`

| Método | Ruta |
|---|---|
| GET | `/api/seguimiento/especial/registros` (filtros: `periodoId`, `secretariaId`, `estatus`, `estrategiaId`, `q`) |
| GET | `/api/seguimiento/especial/registros/{id}` |
| GET | `/api/seguimiento/especial/resumen?periodoId=` |
| POST | `/api/seguimiento/especial/registros/{id}/aprobar` · `/observar` (`{ comentario }`) |

---

## 5. Reportes y Excel · permiso `VER_REPORTES` o `CAPTURAR`

Con `VER_REPORTES` se ve todo y se puede filtrar por dependencia. Con solo `CAPTURAR` se ve **únicamente la propia**, aunque se mande otro `secretariaId`. El JSON incluye `filtros` con lo que realmente se aplicó.

| Método | Ruta | Filtros |
|---|---|---|
| GET | `/api/reportes/proespinna` | `alcance`, `anio`, `trimestre`, `secretariaId`, `objetivoId` |
| GET | `/api/reportes/proespinna/excel` | los mismos; descarga un `.xlsx` |
| GET | `/api/reportes/proespinna/servicios` | `alcance`, `anio`, `trimestre`, `secretariaId` (sin trimestre = Informe Anual) |
| GET | `/api/reportes/especial` | `alcance`, `anio`, `trimestre`, `secretariaId`, `estrategiaId` |
| GET | `/api/reportes/especial/excel` | los mismos; descarga un `.xlsx` |
| GET | `/api/reportes/especial/servicios` | `alcance`, `anio`, `trimestre`, `secretariaId` (sin trimestre = informe anual) |

- `alcance=aprobados` (por defecto) cuenta solo los aprobados. `alcance=enviados` cuenta enviados, observados y aprobados.
- Los dos Excel traen el **formato oficial** (PROESPINNA de A a W, Especial de A a AZ), más una hoja de totales y otra de "Filtros". En el Especial, la hoja de totales se llama "Servicios por dependencia" y sigue la tabla del informe trimestral.
- `proespinna/servicios` y `especial/servicios` alimentan el **Informe de Acciones** (trimestral y anual) de cada programa. Las dependencias salen en el **orden de las plantillas oficiales**. Cada actividad trae `estrategia`, `accion`, `nombre`, `descripcion`, `cobertura` y `nna`, que son las columnas de la tabla del informe. `notaTecnica` es el texto oficial con el periodo ya puesto.
- Los dos devuelven `programa`, `periodo` ("Abril - Junio 2026"), `totalServicios`, `notaTecnica` y `dependencias`. Aparecen **todas las participantes del programa, aunque vayan en 0**, y cada una trae `serviciosPrestados`, `porMes`, `porGrupoEdad` y `actividades`. **Un servicio prestado = un NNA atendido**, según la nota técnica oficial.
- Descarga desde el frontend: pedir con `fetch` y el token, leer el nombre del archivo del encabezado `Content-Disposition` y guardar el `blob`.

| Reporte | Secciones del JSON |
|---|---|
| PROESPINNA | `resumen`, `poblacion` (5 rangos de edad × sexo), `porObjetivo`, `porEstrategia`, `porMes`, `avanceSecretarias`, `coberturaAcciones`, `municipios` (top 10), `colaboracion` (top 10), `otrasAsociadas`, `porCobertura` |
| Especial | `resumen`, `porEdad` (18 edades × sexo), `porGrupoEdad` (4 grupos), `porEstrategia`, `coberturaLineas`, `lineasMasAtendidas` (top 10), `porMes`, `avanceSecretarias`, `municipios`, `colaboracion`, `porCobertura` |

"NNA" cuenta **atenciones**, no personas: una niña que fue a 3 talleres cuenta 3 veces.

---

## 6. Administración

| Método | Ruta | Permiso | Cuerpo y filtros |
|---|---|---|---|
| GET | `/api/usuarios` | GESTIONAR_USUARIOS o SUPERVISAR | paginado. Filtros: `q`, `rol`, `activo` |
| GET | `/api/usuarios/{id}` | GESTIONAR_USUARIOS o SUPERVISAR | — |
| POST | `/api/usuarios` | GESTIONAR_USUARIOS | `{ username, correo, password, rol, secretariaId }` |
| PUT | `/api/usuarios/{id}` | GESTIONAR_USUARIOS | `{ correo, rol, secretariaId }` |
| PATCH | `/api/usuarios/{id}/estado` | GESTIONAR_USUARIOS | `{ activo }` |
| GET | `/api/roles` | GESTIONAR_USUARIOS o SUPERVISAR | lista de roles para el combo |
| GET · POST | `/api/secretarias` | GET: GESTIONAR_USUARIOS o SUPERVISAR · POST: GESTIONAR_USUARIOS | paginado (`q`, `activo`) · `{ nombre, siglas, participaProespinna, participaEspecial }` |
| PUT · PATCH | `/api/secretarias/{id}` · `/{id}/estado` | GESTIONAR_USUARIOS | `{ nombre, siglas, participaProespinna?, participaEspecial? }` (al editar, `null` = no cambia) · `{ activo }` |
| GET | `/api/auditoria` | GESTIONAR_USUARIOS o SUPERVISAR | paginado. Filtros: `usuario`, `accion`, `desde`, `hasta` |
| GET · POST | `/api/periodos` | GET: GESTIONAR_PERIODOS o SUPERVISAR · POST: GESTIONAR_PERIODOS | `{ anio, trimestre, abierto }` |
| PATCH | `/api/periodos/{id}/estado` | GESTIONAR_PERIODOS | `{ activo }` (abre o cierra el trimestre) |

Cada capturista pertenece a **una** dependencia, y una dependencia no puede tener dos capturistas.

---

## 7. Operación

| Ruta o archivo | Para qué |
|---|---|
| `GET /actuator/health` | público; responde `{"status":"UP"}` si el backend y la base están bien. Lo usan Docker y el servidor |
| `.env` | contraseñas y configuración; nunca se sube a git (ver `.env.example`) |
| `src/main/resources/db/migration` | versiones de la base de datos (Flyway). Un cambio de tablas = un archivo nuevo `V3__...sql`; nunca se edita uno ya aplicado |
| `docker compose up -d --build` | levanta Postgres y el backend juntos, con los valores del `.env` |
