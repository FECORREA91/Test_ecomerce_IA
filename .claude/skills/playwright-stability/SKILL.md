---
name: playwright-stability
description: Patrones para tests de Playwright estables y rápidos - esperas correctas, aislamiento de datos, autenticación con storageState, paralelismo, retries y cuarentena de flaky tests. Usar al escribir esperas, al depurar fallos intermitentes o al ajustar la configuración de ejecución.
---

# Playwright Stability

## When to Use

- Un test pasa y falla sin cambios.
- Se escribe cualquier espera o sincronización.
- La suite es lenta o falla solo en CI / en paralelo.

## How It Works

### Esperas: tabla de reemplazo

| Evitar                                       | Usar                                                 |
| -------------------------------------------- | ---------------------------------------------------- |
| `await page.waitForTimeout(3000)`            | `await expect(locator).toBeVisible()`                |
| `await page.waitForLoadState('networkidle')` | Esperar el elemento que indica "listo"               |
| `expect(await loc.count()).toBe(3)`          | `await expect(loc).toHaveCount(3)`                   |
| `expect(await loc.textContent()).toBe('x')`  | `await expect(loc).toHaveText('x')`                  |
| `await page.click('#btn')`                   | `await page.getByRole('button', { name }).click()`   |
| Polling manual con bucles                    | `await expect.poll(() => api.status()).toBe('DONE')` |

### Esperar una respuesta de red

Registra la espera **antes** de la acción que dispara la petición:

```typescript
// dentro de una interacción de src/interactions (los specs no usan page)
const page = BrowseTheWeb.as(actor).page;
const response = page.waitForResponse((r) => r.url().includes('/api/orders') && r.ok());
await CheckoutUI.placeOrderButton.locateFor(actor).click();
await response;
```

### Aislamiento

- Cada test crea sus propios datos (API en una fixture, o `Seed.*` en `localStorage` en Luma) y no depende del orden.
- En paralelo, evita colisiones: datos únicos por test (`Date.now()`, `test.info().testId`) o un usuario por worker (`test.info().parallelIndex`).
- Autenticación: una vez en el proyecto `setup` → `storageState`. No hagas login por UI en cada test salvo en los tests de login.

### Fixtures con preparación y limpieza

```typescript
export const test = base.extend<{ order: Order }>({
  order: async ({ request }, use) => {
    const order = await createOrderViaApi(request); // preparar por API: rápido y estable
    await use(order);
    await deleteOrderViaApi(request, order.id); // limpieza aunque el test falle
  },
});
```

### Retries y detección

- `retries: 2` solo en CI; en local 0 para ver los problemas.
- Un test que pasa en retry queda como **flaky** en Playwright y Allure: trátalo como bug, no como verde.
- Detectar: `npm run test:flaky -- tests/e2e/cart/cart.spec.ts` (10 repeticiones sin retries).

### Cuarentena

```typescript
test('checkout with coupon', async ({ shopper }) => {
  test.fixme(true, 'Flaky - SHOP-512');
  // ...
});
```

Siempre con ID de issue y `allureMeta({ issue: 'SHOP-512' })`. Revisar la cuarentena en cada sprint.

### Depurar

```bash
npx playwright test <spec> --project=chromium --debug        # inspector paso a paso
npx playwright test <spec> --trace on                        # forzar trace
npx playwright show-trace test-results/<test>/trace.zip      # DOM, red y consola por acción
npx playwright test --ui                                     # modo UI con time-travel
```

## Examples

- Flujo guiado: `/qa-flaky tests/e2e/cart/cart.spec.ts` (agente `flaky-test-hunter`).
- Referencia de autenticación: `tests/setup/auth.setup.ts` + `dependencies: ['setup']` en `playwright.config.ts`.
