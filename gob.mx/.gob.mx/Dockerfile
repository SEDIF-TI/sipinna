# ---------- Etapa 1: compilar (tiene Maven y el JDK, no llega a producción) ----------
FROM maven:3.9-eclipse-temurin-21 AS compilar
WORKDIR /app
# Primero solo el pom: así Docker reutiliza las dependencias descargadas si el pom no cambió
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src src
RUN mvn -q -B package -DskipTests

# ---------- Etapa 2: ejecutar (solo el JRE y el .jar, imagen más chica y segura) ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
# Usuario sin privilegios: si alguien lograra entrar al contenedor, no sería root
RUN groupadd --system sipinna && useradd --system --gid sipinna sipinna
COPY --from=compilar /app/target/*.jar app.jar
USER sipinna
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
