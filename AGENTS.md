# AGENTS.md

Chronos: personal, single-user local calendar for timeboxing Linear work. Commands and layout: [README.md](README.md). UI rules: [web/src/app/ui/README.md](web/src/app/ui/README.md). This file only holds rules those do not state.

## Backend

- Package by feature (`task`, `event`, `settings`) with `domain`, `application` (use cases and ports) and `adapter`. Create a folder only when it holds code.
- Dependencies: `settings` may use `event`, `event` may use `task`. No cycles.
- The domain is plain Java: no Spring, Mongo or Linear.

## Time

- Stored in UTC. In V1 the zone is fixed to `America/Bogota` and hours show in 12-hour format. `event` does not read the zone from `settings`.
- An event ends on the day it starts.

## Language

- Values are in English in code and data. The client translates them (EN and ES from its own dictionary, no i18n library).

## Linear

- Items are read, never stored.
- The key lives in the env var `LINEAR_API_KEY`. It never reaches the client or Mongo.

## Not built yet

Linear integration, the client dictionary, use cases and adapters. Today only domain models exist. Do not look for them.

## Tests and comments

- Test only complex logic. No tests for plain models, enums, DTOs, configuration or trivial validation.
- Do not add tests or coverage exclusions just to move the coverage number.
- Comment only what the code cannot say.

## Git

`main` is the only long-lived branch. One branch and one PR per issue. Conventional Commits. Squash merge.
