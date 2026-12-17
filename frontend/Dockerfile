# ---------- Etapa 1: compilar React (Node solo existe aquí) ----------
FROM node:22-alpine AS compilar
WORKDIR /app

# Primero solo las dependencias: Docker las reutiliza si package.json no cambió
COPY package.json package-lock.json ./
RUN npm ci

# Después el resto del código y la compilación (genera la carpeta dist/)
COPY . .
RUN npm run build

# ---------- Etapa 2: servir con Nginx (imagen chica, sin Node) ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilar /app/dist /usr/share/nginx/html
EXPOSE 80
