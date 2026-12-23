---
name: playwright-screenplay
description: Convenciones del patrón Screenplay para Playwright + TypeScript en este repo - actor y habilidades, Targets (UI maps), interacciones, tareas, preguntas, fixture shopper, pasos de Allure y estrategia de locators. Usar al crear o modificar Targets, tareas, preguntas, habilidades, fixtures o specs.
---

# Playwright Screenplay

Implementación propia y ligera (sin Serenity/JS). Regla resumida: `.claude/rules/playwright-screenplay.md`.

## When to Use

- Automatizar una pantalla o flujo nuevo.
- Añadir Targets, interacciones, tareas o preguntas a las existentes.
- Dar al actor una habilidad nueva (otro cliente, otro almacenamiento).
- Refactorizar specs con selectores en línea, tareas con lógica de UI o UI maps demasiado grandes.

## How It Works

### Capas y dependencias

```text
tests/e2e/**.spec.ts -> src/fixtures -> src/tasks | src/questions -> src/interactions -> src/ui -> src/abilities -> src/screenplay -> src/utils
     (expect)          (actor shopper)  (negocio)  (lecturas)        (click, fill...)   (Targets)   (Page, storage)   (Actor, Task...)
```

- `Actor`: `whoCan(...abilities)`, `attemptsTo(...activities)`, `asks(question)`, `sees(target)`.
- `Activity` = `Task` (objetivo de negocio) o `Interaction` (acción de bajo nivel). Misma interfaz: `performAs(actor)` + `toString()`.
- `Question<T>`: `answeredBy(actor)` + `toString()`.
- Barrels: `@screenplay`, `@abilities`, `@interactions`, `@tasks`, `@questions`, `@ui`.

### 1. Target (UI map)

Un archivo por pantalla o zona compartida en `src/ui/<Nombre>UI.ts`. Los Targets solo localizan: sin acciones, lecturas ni `expect`.

```typescript
import { Target } from './Target';

export const WishlistUI = {
  heading: Target.the('the Wishlist heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'My Wishlist', level: 1 }),
  ),
  /** Parametrizado: función que devuelve un Target. */
  item: (name: string): Target =>
    Target.the(`the wishlist item "${name}"`).locatedBy((page) =>
      page.getByRole('listitem').filter({ hasText: name }),
    ),
};
```

Expórtalo en `src/ui/index.ts`. Para componer, usa `otroTarget.locate(page)` dentro de `src/ui` (ver `CartUI.line`).

### 2. Interacción

Solo si ninguna de `src/interactions` sirve (`Click`, `Enter`, `Blur`, `Check`/`Uncheck`/`Select`, `Press`/`Focus`/`Tab`, `Open`/`Resize`). Genérica, sobre un Target, vía una habilidad:

```typescript
import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import type { Target } from '../ui/Target';

export const Hover = {
  over: (target: Target): Activity =>
    Interaction.where(`hovers over ${target.toString()}`, (actor) => target.locateFor(actor).hover()),
};
```

### 3. Tarea

Intención de negocio compuesta de interacciones u otras tareas. Descripción en tercera persona, sin el actor:

```typescript
import { Click } from '../interactions/Click';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { WishlistUI } from '../ui/WishlistUI';

export const RemoveFromWishlist = {
  theProduct: (name: string): Activity =>
    Task.where(
      `removes "${name}" from the wishlist`,
      Click.on(WishlistUI.removeButton(name)).acceptingTheDialog(),
    ),
};
```

Datos sensibles con `Enter.theValue(secret, { masked: true })`. Estado previo sin UI con `Seed.*` antes del primer `Navigate`.

### 4. Pregunta

Lee y devuelve; nunca afirma ni cambia estado:

```typescript
import { Question } from '../screenplay/Question';
import { WishlistUI } from '../ui/WishlistUI';

export const Wishlist = {
  count: (): Question<number> =>
    Question.about('the number of wishlist items', (actor) => WishlistUI.items.locateFor(actor).count()),
};
```

Para afirmar sobre un elemento no hace falta pregunta: `expect(shopper.sees(WishlistUI.heading)).toBeVisible()`.

### 5. Habilidad y fixture

```typescript
export class CallTheStoreApi extends Ability {
  constructor(readonly client: LumaSiteClient) {
    super();
  }
  static using(client: LumaSiteClient): CallTheStoreApi {
    return new CallTheStoreApi(client);
  }
  static as(actor: Actor): CallTheStoreApi {
    return actor.abilityTo(CallTheStoreApi);
  }
}
```

Regístrala en `src/fixtures/index.ts` dentro de `new Actor('Shopper').whoCan(...)` y expórtala en `src/abilities/index.ts`. Helpers internos de una habilidad → `src/abilities/support/`.

### 6. Spec

```typescript
import { test, expect } from '@fixtures';
import { Navigate, Seed, RemoveFromCart } from '@tasks';
import { LastDialog, OrderSummary } from '@questions';
import { CartUI, HeaderUI } from '@ui';

test(
  'LUMA-14 removing a line recalculates totals and the badge',
  { tag: ['@regression'] },
  async ({ shopper }) => {
    // Arrange
    await shopper.attemptsTo(Seed.cart([{ product: sylvia }, { product: portia }]), Navigate.toCart());
    // Act
    await shopper.attemptsTo(RemoveFromCart.theProduct(sylvia.name));
    // Assert
    expect(await shopper.asks(LastDialog.message())).toBe('Remove this item from your cart?');
    await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
    await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');
    await expect.poll(() => shopper.asks(OrderSummary.of('cart').total())).toBe(expected.total);
  },
);
```

Prohibido en specs: selectores, `page`, `new Actor`, `.locate(`, `abilityTo`, `performAs`, `answeredBy`, importar de `@playwright/test`.

### Estrategia de locators

| Prioridad | Locator                                       | Cuándo                                      |
| --------- | --------------------------------------------- | ------------------------------------------- |
| 1         | `getByRole('button', { name })`               | Botones, links, headings, checkboxes, filas |
| 2         | `getByLabel`, `getByPlaceholder`, `getByText` | Campos de formulario y textos               |
| 3         | `getByTestId` (`data-test`)                   | Sin rol/texto estable                       |
| 4         | `locator('css')`                              | Último recurso, con comentario              |
| —         | XPath                                         | Prohibido                                   |

### Pasos en el reporte

`Actor.attemptsTo` envuelve cada actividad en `test.step('<actor> <actividad>', ..., { box: true })`: Playwright y Allure muestran pasos de negocio anidados por tarea ("Shopper completes the checkout with standard shipping" → "Shopper fills the shipping address" → ...) y el error apunta a la línea del spec. Por eso **no** se usa `@step` en la capa Screenplay; el decorador de `src/utils/step.ts` queda solo para los clientes de `src/api`. `asks` no crea paso: `expect.poll` puede preguntar muchas veces.

## Examples

- Pantalla nueva: `/qa-page Wishlist /wishlist.html`.
- Referencias en el repo: `src/ui/CartUI.ts` (Targets parametrizados `line(name)` y CSS justificado), `src/tasks/Checkout.ts` (tarea compuesta con datos enmascarados), `src/questions/Shop.ts` (preguntas de precios y pedidos), `tests/e2e/cart/cart.spec.ts`.
- Anti-patrones que el hook `.claude/hooks/playwright-guard.js` señala: `expect` o `process.env` en la capa Screenplay, archivos en `src/pages`/`src/components`, selectores, `page.`, `new Actor` o internals de Screenplay en specs, import de `@playwright/test` en specs, `waitForTimeout`, `networkidle`, `test.only`, XPath.
