---
name: allure-reporting
description: Reportería con Allure 3 para Playwright - configuración de allure-playwright, etiquetas (epic/feature/story/severity), pasos, adjuntos, categorías, historial y publicación en CI. Usar al añadir metadatos a tests, adjuntar evidencia, configurar el reporte o analizar resultados.
---

# Allure Reporting

## When to Use

- Escribir un spec nuevo (metadatos obligatorios).
- Adjuntar evidencia (respuestas de API, datos, capturas).
- Cambiar la configuración del reporte, categorías o historial.
- Publicar el reporte en CI.

## How It Works

### Piezas

| Pieza                 | Rol                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `allure-playwright`   | Reporter de Playwright, escribe `allure-results/*.json` (configurado en `playwright.config.ts`) |
| `allure-js-commons`   | API en tiempo de ejecución: etiquetas, pasos, adjuntos                                          |
| `allure` (v3, Node)   | CLI que genera el reporte HTML desde `allure-results` (`allurerc.mjs`); no requiere Java        |
| `src/utils/allure.ts` | Helpers del repo: `allureMeta`, `attachJson`, `Severity`                                        |

### Etiquetas: convención del repo

```typescript
test.beforeEach(async () => {
  await allureMeta({ epic: 'Shopping', feature: 'Cart', owner: 'qa-team' }); // nivel suite
});

test('adding a product updates the cart badge', { tag: ['@smoke', '@cart'] }, async ({ shopper }) => {
  await allureMeta({ story: 'Add to cart', severity: Severity.CRITICAL, tms: 'TC-12', issue: 'SHOP-431' });
  // ...
});
```

- **Epic > Feature > Story** alimentan la vista "Behaviors".
- **Severity**: `blocker` (camino crítico caído), `critical` (feature principal), `normal` (por defecto), `minor`, `trivial`.
- **Tags de Playwright** (`@smoke`) se exportan como tags de Allure automáticamente.
- `issue` / `tms` generan enlaces con las plantillas `ISSUE_TRACKER_URL` / `TMS_URL`.

### Pasos

- Tareas e interacciones: automáticas vía `shopper.attemptsTo(...)`, que abre un `test.step` con `box: true` por actividad ("Shopper adds Sylvia Capri to the cart"), anidado por tarea. Clientes de `src/api`: vía `@step`.
- Bloques en el spec: `await test.step('Verify totals', async () => { ... })`.
- `allure-js-commons` también expone `step()`, pero preferimos `test.step` para verlo también en el reporte HTML de Playwright y en el trace.

### Adjuntos

- Screenshot, video y trace de los fallos se adjuntan solos (`screenshot: 'only-on-failure'`, `video`/`trace: 'retain-on-failure'`).
- Manuales:

  ```typescript
  await attachJson('order response', await response.json()); // helper del repo
  await allure.attachment('page html', await page.content(), allure.ContentType.HTML);
  ```

- Nunca adjuntes tokens ni datos personales (ver `.claude/rules/qa-security.md`).

### Categorías y entorno

Definidas en `playwright.config.ts` (`categories`, `environmentInfo`). Clasifican fallos por regex del mensaje: timeouts, problemas de locator, defectos de producto (`failed`) y de test (`broken`). Añade categorías cuando un tipo de fallo se repite.

### Generar y ver

```bash
npm run clean            # borrar resultados previos (si no, se mezclan ejecuciones)
npm test
npm run report           # allure generate + allure open
npm run allure:watch     # reporte en vivo mientras corren los tests
```

### Historial y CI

- `allurerc.mjs` define `historyPath: ./allure-history/history.jsonl`: guarda tendencias, detecta flaky y "new failed".
- En CI (`.github/workflows/e2e.yml`): cada navegador sube su `allure-results`, el job `report` los fusiona, restaura `allure-history` desde la caché, genera el reporte y lo publica como artefacto. Para GitHub Pages, añade `actions/upload-pages-artifact` + `actions/deploy-pages` sobre `allure-report/`.

## Examples

- Test de referencia con metadatos completos: `tests/e2e/auth/login.spec.ts`.
- Analizar una ejecución: `/qa-run @smoke` (usa el agente `allure-report-analyst`).
