# Chronos

Personal desktop calendar for timeboxing Linear work. It runs locally and has no authentication, so every published port is bound to `127.0.0.1`.

## Prerequisites

- Docker with the compose plugin (run everything in containers).
- For development: Node 26 with pnpm 12, and JDK 25 or newer. Maven is provided by the wrapper.

## Run everything with Docker

```sh
cp .env.example .env   # local-only placeholders; change them if you like
docker compose up --build          # foreground; stop with Ctrl+C
docker compose up --build --wait   # background; returns when the containers are healthy
docker compose down                # stop; data is kept
```

Open http://localhost:8080. The app serves the compiled client and the API on the same origin. Health: http://localhost:8080/actuator/health.

`.env` is git-ignored. The Mongo init script (`mongo-init/create-app-user.js`) creates the `MONGO_USER` user with `readWrite` on `MONGO_DATABASE` only, and the app connects with it. MongoDB only runs init scripts on an empty volume, so changing the credentials in `.env` later has no effect on existing data. Reset it deliberately with `docker compose down -v`, which erases the data.

`LINEAR_API_KEY` is optional: without it the app starts and the Linear connection reads as not set. To connect, create a personal API key in Linear (Settings, Security & access), add `LINEAR_API_KEY=<key>` to `.env` and restart the app. The key only lives in the environment; it is never sent to the client or stored. In development mode the `. ./.env` line below picks it up.

## Development mode

Only MongoDB runs in Docker; the API and the client run on the host. The API listens on `127.0.0.1:8080`, the same port as the Docker app, so run only one mode at a time.

```sh
docker compose up -d mongo

# API on :8080 (load .env first)
set -a; . ./.env; set +a
./api/mvnw -f api/pom.xml spring-boot:run

# Client on :4200, proxying /api and /actuator to :8080
pnpm --dir web install
pnpm --dir web start
```

Stop the client and the API with Ctrl+C in their terminals, then `docker compose down`.

Rules for working on the code, including with AI agents: [`AGENTS.md`](AGENTS.md).

## Checks

GitHub Actions runs these on every pull request and push to `main` (`web`, `api` and `image` workflows). Run the same commands locally:

```sh
# Client
pnpm --dir web tokens   # must leave tokens.css unchanged
pnpm --dir web format:check   # fix with: pnpm --dir web format
pnpm --dir web lint
pnpm --dir web test --no-watch
pnpm --dir web build

# API
./api/mvnw -f api/pom.xml spotless:check   # fix with: spotless:apply
./api/mvnw -f api/pom.xml checkstyle:check
./api/mvnw -f api/pom.xml verify   # tests plus the coverage gate
./api/mvnw -f api/pom.xml package -DskipTests

# Image
docker compose up --build --wait   # needs .env; then open http://localhost:8080
```

`verify` fails if API line or branch coverage drops below 85%. The classes left out of the measure (Mongo adapters, Spring configuration classes, REST DTO records and types without complex logic) are listed in the `jacoco-maven-plugin` `excludes` in `api/pom.xml`.

## Layout

- `web/`: Angular client, one folder per feature, lazy routes. UI components and design tokens: [`web/src/app/ui/README.md`](web/src/app/ui/README.md).
- `api/`: Spring Boot API under `dev.andrex.chronos`, one package per feature (`task`, `event`, `settings`) plus two shared ones.
  - Each feature has hexagonal layers, added when they hold code. Fixed values live in an `enums` package under `domain`.
    - `domain/`: models and rules in plain Java.
    - `application/`: use cases and ports.
    - `adapter/`: `in/rest`, `out/mongo` and `out/linear`.
  - `shared/`: code used by several features, such as validation helpers.
  - `config/`: Spring configuration, including serving the client from the API.
- `mongo-init/`: MongoDB init scripts.
- `Dockerfile`: builds the client, embeds it in the API, and runs on a Java 25 JRE.
- `compose.yaml`: `app` and `mongo` services.
