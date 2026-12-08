FROM node:26-alpine AS web
WORKDIR /web
RUN npm install --global pnpm@12.23.0
COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY web/ ./
RUN pnpm build

FROM eclipse-temurin:25-jdk AS api
WORKDIR /api
# Without curl and unzip, mvnw falls back to a Java downloader that Maven Central rejected with HTTP 429 in CI.
RUN apt-get update \
    && apt-get install --yes --no-install-recommends curl unzip \
    && rm -rf /var/lib/apt/lists/*
COPY api/.mvn .mvn
COPY api/mvnw api/pom.xml ./
RUN ./mvnw --batch-mode dependency:go-offline
COPY api/src src
COPY --from=web /web/dist/chronos/browser src/main/resources/static
RUN ./mvnw --batch-mode package -DskipTests

FROM eclipse-temurin:25-jre
RUN apt-get update && apt-get install --yes --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home chronos
USER chronos
WORKDIR /app
COPY --from=api /api/target/chronos-*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
