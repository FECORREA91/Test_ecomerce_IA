---
paths:
  - 'src/**/*.ts'
  - 'tests/**/*.ts'
---

# Playwright + POM

## Capas

| Capa                          | Puede                                                | No puede                                                         |
| ----------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| `tests/**/*.spec.ts`          | usar fixtures, llamar acciones, afirmar con `expect` | definir selectores, instanciar page objects, usar `page.locator` |
| `src/pages`, `src/components` | definir locators, encadenar acciones, devolver datos | importar `expect`, leer `process.env`, depender de otros specs   |
| `src/fixtures`                | instanciar page objects, preparar datos/estado       | contener lógica de negocio                                       |
| `src/data`                    | datos tipados y builders                             | secretos literales                                               |

## Locators

1. `getByRole(role, { name })` — refleja lo que ve el usuario y la accesibilidad.
2. `getByLabel` / `getByPlaceholder` / `getByText` para formularios y textos.
3. `getByTestId` — atributo configurado en `testIdAttribute` (`data-test`).
4. CSS solo como último recurso y con comentario del motivo. **XPath prohibido.**

Encadena y filtra en lugar de escribir selectores largos:

```typescript
this.items.filter({ hasText: productName }).getByRole('button', { name: 'Add to cart' });
```

## Page objects

- Heredan de `BasePage` y declaran `protected readonly path`.
- Locators como `readonly` en el constructor, nunca strings sueltos.
- Acciones de negocio (`login`, `addToCart`), no acciones de UI (`clickButton`).
- Decorar acciones con `@step('...')` para que aparezcan en Allure.
- Partes repetidas entre páginas → `src/components/`, compuestas por la página (`this.header`).

## Specs

- `import { test, expect } from '@fixtures'`.
- Estructura AAA: preparar (fixtures / `goto`), actuar (acciones del POM), afirmar (`expect`).
- Nombre del test = comportamiento esperado: `'locked-out user sees an error'`.
- Aserciones web-first: `await expect(locator).toHaveText(...)`, no `expect(await locator.textContent())`.
- Data-driven con `for (const data of cases)` y título único por caso.
- Tags obligatorios: nivel (`@smoke` | `@regression`) + feature (`@cart`, `@auth`...).

## Esperas

- Prohibido: `waitForTimeout`, `waitForLoadState('networkidle')`, `page.$`, `ElementHandle`.
- Permitido: auto-wait de locators, aserciones web-first, `page.waitForResponse(predicate)`, `expect.poll`.

## Autenticación

- El login se hace una vez en `tests/setup/auth.setup.ts` y se reutiliza con `storageState`.
- Los tests de login usan `test.use({ storageState: { cookies: [], origins: [] } })`.
