---
paths:
  - '**/*.ts'
---

# TypeScript para código de pruebas

- `strict: true`. Prohibido `any`; usar `unknown` y estrechar el tipo.
- `import type` para importaciones que solo son tipos (`consistent-type-imports`).
- Toda promesa de Playwright se espera con `await` (`no-floating-promises`, `missing-playwright-await`).
- `const` por defecto; `let` solo si se reasigna; nunca `var`.
- Datos inmutables: `as const`, `readonly`, `Object.freeze` para configuración.
- Archivos de clase y de Screenplay en PascalCase (`BrowseTheWeb.ts`, `CartUI.ts`, `Checkout.ts`); el resto en camelCase (`users.ts`); specs en kebab-case (`add-to-cart.spec.ts`).
- Funciones pequeñas (< 40 líneas), un nivel de abstracción por función.
- Sin `console.log` en código de pruebas: usar `test.step`, `test.info().annotations` o adjuntos de Allure.
- Comentarios solo para explicar el porqué (un workaround, una regla de negocio), no el qué.
