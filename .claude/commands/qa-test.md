---
description: Automatiza uno o varios escenarios como specs de Playwright sobre la capa Screenplay (actor `shopper`), con metadatos de Allure, y los ejecuta.
argument-hint: <escenario(s), ID o ruta del plan en specs/, o ruta del spec a ampliar>
---

# /qa-test

Usa el agente `qa-test-writer` para automatizar:

$ARGUMENTS

1. Si el escenario viene de `specs/*.plan.md`, úsalo como fuente (pasos y resultado esperado).
2. Opcional, para pantallas que aún no conoces: pide a `playwright-test-generator` un borrador grabado en `specs/drafts/`. Úsalo solo como referencia de locators y pasos.
3. Completa la capa Screenplay primero (Targets, tareas o preguntas faltantes); nunca selectores ni `page` en el spec.
4. Escribe o amplía `tests/e2e/<feature>/<nombre>.spec.ts` con `test`/`expect` desde `@fixtures`, tags (`@smoke`|`@regression` + feature) y `allureMeta`.
5. Ejecuta: `npx playwright test <spec> --project=chromium`.
6. Ve cada test nuevo fallar una vez (rompe la aserción a propósito y restáurala) para confirmar que verifica algo.
7. Estabiliza: `npx playwright test <spec> --project=chromium --repeat-each=5`.
8. Ejecuta `npm run verify` y borra los borradores de `specs/drafts/` que ya promoviste.
9. Informa qué escenarios quedaron cubiertos y el resultado de la ejecución. Si hay fallos, distingue si son del test o de la aplicación.
