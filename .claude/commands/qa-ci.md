---
description: Modifica u optimiza el pipeline de GitHub Actions de la suite (sharding, caché, estrategia por evento, Allure) o diagnostica un fallo que ocurre solo en CI.
argument-hint: <cambio deseado o descripción del fallo en CI>
---

# /qa-ci

Usa el agente `ci-pipeline-engineer` con la skill `playwright-ci` para:

$ARGUMENTS

1. Lee `.github/workflows/`, `playwright.config.ts` y `package.json`.
2. Aplica el cambio mínimo: artefactos con nombre único, inputs por `env:`, permisos mínimos por job.
3. Valida localmente lo posible (`npm run verify`, `--shard=1/3 --list`, `actionlint` si existe).
4. No hagas push ni dispares workflows sin pedirlo.
5. Informa qué cambió, el efecto esperado y los secretos o variables a configurar.
