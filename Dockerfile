# Etapa 1: compila as telas (React + Vite)
FROM node:22-slim AS web
# Versão mostrada no menu da conta (commit e hora do build), passada pelo scripts/subir.sh
ARG VITE_VERSAO=
ENV VITE_VERSAO=$VITE_VERSAO
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Etapa 2: compila a API com as telas dentro (servidas de classpath:/static)
FROM maven:3.9-eclipse-temurin-25 AS api
WORKDIR /api
COPY api/pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY api/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -B -ntp package -DskipTests

# Etapa 3: imagem final só com o JRE e o jar
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=api /api/target/painel-api.jar app.jar
RUN useradd --system --uid 1001 app
USER app
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
