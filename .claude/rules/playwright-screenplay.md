---
paths:
  - 'src/**/*.ts'
  - 'tests/**/*.ts'
---

# Playwright + Screenplay

Implementación propia y ligera del patrón Screenplay (sin Serenity/JS): un **actor** con **habilidades** realiza **tareas** e **interacciones** sobre **Targets** y responde **preguntas**. Sustituye al antiguo Page Object Model: `src/pages`, `src/components` y `BasePage` ya no existen.

## Capas

| Capa                 | Puede                                                                                    | No puede                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `tests/**/*.spec.ts` | usar fixtures (`shopper`, `user`), `attemptsTo`, `asks`, `sees`, afirmar con `expect`    | selectores, `page`, `new Actor`, `.locate(`, `abilityTo`, `performAs`, `answeredBy` |
| `src/tasks`          | componer interacciones y otras tareas con `Task.where(...)`                              | `expect`, leer `process.env`, usar `page` directamente                              |
| `src/interactions`   | una acción de bajo nivel sobre un Target con una habilidad (`Interaction.where` o clase) | `expect`, lógica de negocio, devolver datos                                         |
| `src/questions`      | leer estado (UI, `localStorage`, data layer) y devolverlo con `Question.about(...)`      | `expect`, cambiar estado                                                            |
| `src/ui`             | definir Targets (`Target.the(...).locatedBy(...)`), uno o varios por pantalla (`*UI.ts`) | acciones, lecturas, `expect`                                                        |
| `src/abilities`      | envolver clientes de bajo nivel (`Page`, storage, data layer); helpers en `support/`     | `expect`, conocer tareas o preguntas                                                |
| `src/screenplay`     | núcleo: `Actor`, `Ability`, `Task`/`Interaction`, `Question`                             | depender de la app bajo prueba                                                      |
| `src/fixtures`       | crear el actor con sus habilidades, datos únicos, fixtures automáticas                   | lógica de negocio                                                                   |
| `src/data`           | datos tipados, factories y tipos de dominio                                              | secretos literales                                                                  |

Flujo: `spec -> fixtures -> tasks | questions -> interactions -> ui -> abilities -> screenplay -> utils`. Nunca al revés. `data` y `config` son hojas. Imports por barrel: `@screenplay`, `@abilities`, `@interactions`, `@tasks`, `@questions`, `@ui`.

## Locators y Targets

1. `getByRole(role, { name })` — refleja lo que ve el usuario y la accesibilidad.
2. `getByLabel` / `getByPlaceholder` / `getByText` para formularios y textos.
3. `getByTestId` — atributo configurado en `testIdAttribute` (`data-test`).
4. CSS solo como último recurso y con comentario del motivo. **XPath prohibido.**

- Todo locator vive en un Target de `src/ui/<Pantalla>UI.ts`, con descripción legible: `Target.the('the Add to Cart button').locatedBy((page) => page.getByRole('button', { name: 'Add to Cart' }))`.
- Targets parametrizados = funciones que devuelven un Target (`CartUI.line(name)`); se componen con `.locate(page)` dentro de `src/ui`, nunca fuera.
- Encadena y filtra en lugar de escribir selectores largos: `lines.locate(page).filter({ hasText: name })`.
- Zonas compartidas (header, modal de login, resumen del pedido, tarjetas de producto) tienen su propio UI map (`HeaderUI`, `SignInModalUI`, `OrderSummaryUI`, `productCardsIn(...)`).

## Interacciones, tareas y preguntas

- **Interacción**: genérica y reutilizable (`Click.on`, `Enter.theValue(v).into`, `Select.option`, `Check.the`, `Press.key`, `Open.path`). Si es nueva, va en `src/interactions/` y se exporta en su barrel.
- **Tarea**: intención de negocio (`AddToCart.with`, `Checkout.completeWith`, `SignIn.withCredentials`), compuesta de interacciones o tareas con `Task.where('<verbo en 3.ª persona> ...', ...)`. Nada de tareas de UI (`clicksTheButton`).
- **Pregunta**: devuelve un valor (`OrderSummary.of('cart').total()`, `StoredSession.email()`); no afirma, no cambia estado.
- Descripciones en tercera persona y sin el actor: `'adds Sylvia Capri to the cart'` → paso "Shopper adds Sylvia Capri to the cart".
- Contraseñas y datos de tarjeta con `{ masked: true }`: nunca llegan al título del paso.
- Diálogos nativos (`alert`/`confirm`): `Click.on(t).acceptingTheDialog()` / `.dismissingTheDialog()`; el texto se lee con `LastDialog.message()`.
- Estado previo sin UI: `Seed.cart/user/session/order` **antes** del primer `Navigate`.
- No uses `@step` en la capa Screenplay: `Actor.attemptsTo` ya envuelve cada actividad en un `test.step` con `box: true`. `@step` queda solo para los clientes de `src/api`.

## Habilidades y actor

- Una habilidad extiende `Ability`, con `static using(...)` para crearla y `static as(actor)` para recuperarla (`actor.abilityTo(Type)`).
- Las disponibles: `BrowseTheWeb` (Page + último diálogo), `ManageBrowserStorage` (siembra y lectura de `localStorage`), `InspectDataLayer` (`adobeDataLayer`).
- Una habilidad nueva se registra en `whoCan(...)` de la fixture `shopper` en `src/fixtures/index.ts`.

## Specs

- `import { test, expect } from '@fixtures'`; tareas, preguntas y UI desde `@tasks`, `@questions`, `@ui`.
- Solo el actor `shopper`: `await shopper.attemptsTo(...)`, `await shopper.asks(...)`, `await expect(shopper.sees(SomeUI.target)).toBeVisible()`.
- Estructura AAA: preparar (`Seed`, `Navigate`), actuar (tareas), afirmar (`expect`).
- Nombre del test = comportamiento esperado: `'locked-out user sees an error'`.
- Aserciones web-first sobre `shopper.sees(Target)`; para valores, `await expect.poll(() => shopper.asks(Question)).toBe(...)`, no `expect(await ...)` sobre algo que cambia.
- Data-driven con `for (const data of cases)` y título único por caso.
- Tags obligatorios: nivel (`@smoke` | `@regression`) + feature (`@cart`, `@auth`...). `allureMeta` y `markKnownDefect` igual que antes.

## Esperas

- Prohibido: `waitForTimeout`, `waitForLoadState('networkidle')`, `page.$`, `ElementHandle`.
- Permitido: auto-wait de locators, aserciones web-first, `page.waitForResponse(predicate)` dentro de una interacción, `expect.poll` en el spec.

## Autenticación

- La sesión se prepara con `Seed.session(user)` (Luma la guarda en `localStorage`); `SignIn.withCredentials` solo en los tests que prueban el login.
- Si se añade una app con login real, se hace una vez en `tests/setup/auth.setup.ts` y se reutiliza con `storageState`; los tests de login usan `test.use({ storageState: { cookies: [], origins: [] } })`.
