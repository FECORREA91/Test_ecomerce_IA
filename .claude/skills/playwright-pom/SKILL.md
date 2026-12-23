---
name: playwright-pom
description: Convenciones de Page Object Model para Playwright + TypeScript en este repo - BasePage, component objects, fixtures, decorador @step, estrategia de locators y estructura de specs. Usar al crear o modificar page objects, fixtures o specs.
---

# Playwright Page Object Model

## When to Use

- Automatizar una pantalla o flujo nuevo.
- Añadir locators o acciones a un page object existente.
- Refactorizar specs con selectores en línea o page objects demasiado grandes.

## How It Works

### Capas y dependencias

```text
tests/e2e/**.spec.ts  ->  src/fixtures  ->  src/pages  ->  src/components  ->  src/utils
        (expect)          (wiring)        (locators + acciones)
```

### 1. Page object

```typescript
import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  readonly header: HeaderComponent;
  readonly firstNameInput: Locator;
  readonly continueButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.firstNameInput = page.getByPlaceholder('First Name');
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.errorMessage = page.getByTestId('error');
  }

  @step('Fill shipping info for "{0}"')
  async fillShippingInfo(firstName: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.continueButton.click();
  }
}
```

### 2. Component object

Para zonas repetidas en varias páginas (header, menú, modales, tablas). No hereda de `BasePage` porque no tiene URL propia; recibe `page` o un `Locator` raíz:

```typescript
export class DataTable {
  constructor(private readonly root: Locator) {}
  row(text: string): Locator {
    return this.root.getByRole('row').filter({ hasText: text });
  }
}
```

### 3. Registrar la fixture

```typescript
// src/fixtures/index.ts
interface PageFixtures {
  checkoutPage: CheckoutPage; /* ... */
}

export const test = base.extend<PageFixtures>({
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
});
```

### 4. Spec

```typescript
import { test, expect } from '@fixtures';

test(
  'shows an error when first name is missing',
  { tag: ['@regression', '@checkout'] },
  async ({ checkoutPage }) => {
    await checkoutPage.goto();
    await checkoutPage.fillShippingInfo('');
    await expect(checkoutPage.errorMessage).toContainText('First Name is required');
  },
);
```

### Estrategia de locators

| Prioridad | Locator                          | Cuándo                                      |
| --------- | -------------------------------- | ------------------------------------------- |
| 1         | `getByRole('button', { name })`  | Botones, links, headings, checkboxes, filas |
| 2         | `getByLabel`, `getByPlaceholder` | Campos de formulario                        |
| 3         | `getByTestId` (`data-test`)      | Sin rol/texto estable                       |
| 4         | `locator('css')`                 | Último recurso, con comentario              |
| —         | XPath                            | Prohibido                                   |

### Decorador `@step`

`src/utils/step.ts` envuelve cada acción en `test.step` con `box: true`: el reporte de Allure muestra pasos de negocio y los errores apuntan a la línea del spec, no al interior del page object. Usa `{0}`, `{1}` para interpolar argumentos. No lo uses en métodos que devuelven locators.

## Examples

- Pantalla nueva: `/qa-page CheckoutPage /checkout-step-one.html`.
- Referencias en el repo: `src/pages/InventoryPage.ts` (lista filtrada con `item(name)`), `src/components/HeaderComponent.ts`, `tests/e2e/cart/cart.spec.ts`.
- Anti-patrones que el hook `.claude/hooks/playwright-guard.js` bloquea: `expect` en page objects, `page.locator` en specs, `waitForTimeout`, `networkidle`, `test.only`, XPath.
