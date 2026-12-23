---
description: Automatiza escenarios de API con el fixture request y clientes tipados en src/api, con metadatos de Allure.
argument-hint: <endpoint(s), escenarios o ID del plan>
---

# /qa-api

Usa el agente `api-test-writer` con las skills `playwright-api-testing` y `test-data-management` para:

$ARGUMENTS

1. Añade o completa el cliente del recurso en `src/api/clients/` (sin `expect`, con `@step`: los clientes API son el único sitio donde se usa) y registra su fixture en `src/fixtures/api.ts`.
2. Escribe `tests/api/<feature>/<nombre>.api.spec.ts` con `test`/`expect` desde `@fixtures/api`, tags (`@smoke`|`@regression` + feature + `@api`) y `allureMeta`.
3. Cubre éxito, validación (4xx), 401, 403 y 404 cuando apliquen.
4. Ejecuta los specs y luego `--repeat-each=5`.
5. Ejecuta `npm run verify`.
6. Informa los casos cubiertos, el resultado y los defectos de la API encontrados (sin tokens ni datos personales).
