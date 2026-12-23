---
description: Diagnostica y repara tests que fallan de forma determinista (UI cambiada, locator roto) depurándolos en vivo con el MCP de Playwright.
argument-hint: <ruta del spec, @tag o vacío para toda la suite en chromium>
---

# /qa-heal

Usa el agente `playwright-test-healer` sobre:

$ARGUMENTS

1. Si hay una ejecución previa, lee primero `test-results/**/error-context.md` y el trace (skill `playwright-trace`).
2. Ejecuta y depura los tests que fallan en chromium.
3. Clasifica cada fallo: **defecto del test**, **defecto de la app** o **entorno**.
   - Test: corrige el Target en `src/ui/` o la tarea/interacción afectada (nunca selectores ni `page` en el spec).
   - App: no cambies la aserción; repórtalo y marca `test.fixme()` + `allureMeta({ issue })` solo si hay un issue.
   - Entorno: repórtalo sin tocar código.
4. Verifica: `npx playwright test <spec> --project=chromium --repeat-each=3` y `npm run verify`.
5. Informa cada fallo con su causa, la evidencia y el cambio aplicado.

Si el fallo es intermitente (pasa y falla sin cambios), usa `/qa-flaky` en su lugar.
