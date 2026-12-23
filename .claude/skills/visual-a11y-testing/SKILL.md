---
name: visual-a11y-testing
description: Pruebas visuales (toHaveScreenshot) y de accesibilidad automatizada (@axe-core/playwright) sobre el POM de este repo - snapshots estables, máscaras, umbrales, actualización de baselines y auditoría WCAG 2.2 AA con exclusiones justificadas. Usar al añadir regresión visual o chequeos de accesibilidad a una pantalla clave.
---

# Visual & A11y Testing

## When to Use

- Pantallas clave cuyo aspecto es parte del criterio de aceptación (login, checkout, landing).
- Toda pantalla nueva debe pasar el chequeo de accesibilidad automatizado.
- No para validar lógica: eso es E2E o API.

## How It Works

### Estructura

```text
tests/visual/<feature>/*.visual.spec.ts   tag @visual
tests/a11y/<feature>/*.a11y.spec.ts       tag @a11y
src/utils/a11y.ts                         helper axe con las reglas del proyecto
```

Los proyectos de `playwright.config.ts` apuntan a `./tests/e2e`: al crear estas carpetas, añade proyectos (p. ej. `visual-chromium`) con su `testDir`.

### Visual: snapshots estables

```typescript
test(
  'login page matches the baseline',
  { tag: ['@regression', '@visual', '@auth'] },
  async ({ loginPage, page }) => {
    await allureMeta({ story: 'Visual', severity: Severity.NORMAL });
    await loginPage.goto();
    await expect(loginPage.usernameInput).toBeVisible(); // estado "listo" antes de capturar

    await expect(page).toHaveScreenshot('login.png', {
      fullPage: true,
      mask: [], // locators de contenido variable: fechas, avatares, anuncios
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
  },
);
```

- Las baselines dependen del navegador y del SO: se generan **en CI (Linux)** o en el contenedor `mcr.microsoft.com/playwright`, nunca en Windows/macOS local, o fallarán en CI.
- Actualizar: `npx playwright test tests/visual --update-snapshots` y revisar el diff de imágenes en el PR.
- Prefiere capturar un componente (`locator` + `toHaveScreenshot`) a la página entera: menos ruido.
- Configuración común en `playwright.config.ts`: `expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide' } }`.

### Accesibilidad con axe

Requiere `npm i -D @axe-core/playwright`.

```typescript
// src/utils/a11y.ts
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

export async function scanA11y(page: Page, options: { exclude?: readonly string[] } = {}) {
  const builder = (options.exclude ?? []).reduce(
    (b, selector) => b.exclude(selector),
    new AxeBuilder({ page }).withTags([...WCAG_TAGS]),
  );
  return builder.analyze();
}
```

```typescript
test(
  'inventory page has no WCAG AA violations',
  { tag: ['@regression', '@a11y', '@inventory'] },
  async ({ inventoryPage, page }) => {
    await allureMeta({ story: 'Accessibility', severity: Severity.CRITICAL });
    await inventoryPage.goto();
    await expect(inventoryPage.items.first()).toBeVisible();

    const results = await scanA11y(page);

    await attachJson('axe-violations', results.violations);
    expect(results.violations).toEqual([]);
  },
);
```

- Una violación conocida se excluye **con issue**: `exclude` o `disableRules(['color-contrast'])` + comentario con el ID y `allureMeta({ issue })`. Nunca desactivar reglas en bloque.
- axe detecta solo una parte de los problemas: teclado y foco se prueban aparte (`page.keyboard.press('Tab')` + `toBeFocused()`); lectores de pantalla, manual.

## Examples

- `/qa-visual "login y checkout: visual + a11y"` (agente `visual-a11y-tester`).
- Criterios WCAG detallados: skill `accessibility`.
