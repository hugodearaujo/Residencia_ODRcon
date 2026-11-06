# Etapa 1: compila o jar com Maven
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app
# Baixa as dependências antes de copiar o código, pra cachear essa camada
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY src ./src
RUN mvn -B -ntp package -DskipTests

# Etapa 2: imagem final só com o JRE e o jar
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN useradd --system --uid 1001 app
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
