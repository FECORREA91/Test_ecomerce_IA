# Test QA Automation with IA

Framework de automatización de QA con **Playwright + TypeScript**, arquitectura **Screenplay** (actores, habilidades, tareas, interacciones y preguntas; implementación propia, sin dependencias extra) y reportería **Allure 3**, aplicado a la tienda demo **[Luma](https://luma.enablementadobe.com)**. Incluye una capa de **Claude Code** (agentes, skills, reglas, comandos y hooks) especializada en este stack, que se usó de punta a punta para construir y revisar la suite.

## App bajo prueba

Luma es un sitio **estático**: no hay backend. El carrito, los usuarios, la sesión y los pedidos viven en `localStorage`, los resultados se comunican con `alert()`/`confirm()` nativos y la analítica se publica en `adobeDataLayer`. Eso define la estrategia:

- **Aislamiento por siembra**: cada test prepara su estado con las tareas `Seed.*` del actor (`addInitScript` antes de cargar la página). No hay login compartido ni `storageState`.
- **API = HTTP del sitio**: el proyecto `api` valida rutas (200/404, tipos de contenido) y el contrato del catálogo (`js/products.js`) sin navegador.
- **Terceros bloqueados**: Adobe Launch y RUM se abortan, y se neutraliza el _prehiding_ (`body{opacity:0}`) que dejan al no cargar.

Descubrimiento y plan: [`specs/luma.discovery.md`](specs/luma.discovery.md) y [`specs/luma.plan.md`](specs/luma.plan.md) (34 escenarios, LUMA-01..34).

## Inicio rápido

```bash
cp .env.example .env      # BASE_URL apunta a Luma por defecto
npm ci
npx playwright install
npm run test:smoke        # smoke en los 3 navegadores
npm run report            # genera y abre el reporte Allure
```

Requisitos: Node.js 20+ (CI usa Node 26). Allure 3 es un paquete de Node: no hace falta Java.

> Si ya tenías un `.env` de otra app, revisa `BASE_URL`: `dotenv` no sobrescribe variables, así que un `BASE_URL` antiguo manda sobre el valor por defecto. Esto afecta también al servidor MCP de los Playwright Test Agents.

## Cobertura

| Capa          | Specs                                                                | Tests | Qué cubre                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E2E UI        | `tests/e2e/{product,cart,checkout,auth,home,catalog,analytics,data}` | 50    | Compra completa, totales (10 % de impuesto, envío 5/15/25), registro, login, newsletter, navegación, catálogo, eventos `adobeDataLayer`, contrato de la siembra |
| Accesibilidad | `tests/e2e/a11y`                                                     | 5     | axe-core WCAG 2.2 AA (`serious`/`critical`) en home, categoría, producto, carrito y checkout, con **baseline exacto de nodos** por página (solo chromium)       |
| Visual        | `tests/e2e/visual`                                                   | 2     | Hero de la home y resumen del carrito (`toHaveScreenshot`, solo chromium)                                                                                       |
| Semilla       | `tests/e2e/seed.spec.ts`                                             | 1     | Punto de partida de los Playwright Test Agents                                                                                                                  |
| API           | `tests/api`                                                          | 21    | Rutas 200/404 y contrato del catálogo                                                                                                                           |

58 tests por navegador + 21 de API. `@smoke`: 7 journeys críticos.

### Resultados

Primera ejecución en GitHub Actions (2026-12-23, `push` a `main`, 3 navegadores × 2 shards + api). Reporte: <https://fecorrea91.github.io/Test_ecomerce_IA/>

| Proyecto | Pasados | Inestables | Omitidos | Fallidos |
| -------- | ------: | ---------: | -------: | -------: |
| chromium |      56 |          0 |        2 |        0 |
| firefox  |      50 |          1 |        7 |        0 |
| webkit   |      51 |          0 |        7 |        0 |
| api      |      21 |          0 |        0 |        0 |

- Los 12 defectos conocidos cuentan como pasados: fallan por la causa esperada.
- Omitidos: a11y y visual solo corren en chromium (7 en firefox y webkit). En CI tampoco corren los 2 visuales, porque solo hay baselines de Windows.
- Inestable: LUMA-03 (checkout como invitado) en firefox pasó al reintentar.
- En local (Windows, `--retries=0`): chromium 58/58 y api 21/21, también con `--repeat-each=5` (105/105).
- **Workers**: con 4 workers en una máquina de 8 hilos, firefox satura la CPU y aparecen timeouts (3-9 fallos de 50; con 2 workers, 50/50). CI usa 2 workers por celda. En local: `npx playwright test --project=firefox --workers=2`.

## Defectos encontrados

Cada defecto está automatizado como test que **falla mientras el defecto exista** (`markKnownDefect` en `src/utils/knownDefect.ts`): el test se marca como fallo esperado, lleva la anotación `issue` y el tag `@known-defect`, y **comprueba que el error es el del defecto**. Si falla por otra causa (locator roto, timeout, siembra), sale en rojo con `LUMA-xx falló por otra causa`. Cuando se corrija el defecto, el test pasará a "unexpectedly passed" y avisará.

| ID      | Severidad | Defecto                                                                                                                                                               |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LUMA-26 | critical  | A 929×861 la galería _sticky_ de la ficha tapa "Add to Cart" (y el selector de talla): el clic no llega. [Evidencia](specs/evidence/luma-pdp-add-to-cart-overlap.png) |
| LUMA-10 | normal    | La búsqueda no filtra: devuelve productos que no contienen el término                                                                                                 |
| LUMA-31 | normal    | a11y: las tarjetas de Hot Sellers no son alcanzables con teclado; las tallas no se exponen como `radio`                                                               |
| LUMA-33 | normal    | Seguridad: la contraseña se guarda en `localStorage` como Base64 reversible (`btoa`)                                                                                  |
| LUMA-27 | minor     | "Related Products" incluye el propio producto                                                                                                                         |
| LUMA-28 | minor     | Hot Sellers repite un producto (7 únicos de 8)                                                                                                                        |
| LUMA-30 | minor     | 12 enlaces muertos (`href="#"`) en header y footer                                                                                                                    |
| LUMA-32 | minor     | a11y: los enlaces sociales no tienen nombre accesible                                                                                                                 |
| LUMA-34 | minor     | El impuesto se redondea en coma flotante: subtotal 0.15 → muestra 0.01 en lugar de 0.02 (ningún producto actual lo provoca)                                           |
| LUMA-29 | trivial   | Errata "Silvia" en la descripción de Sylvia Capri                                                                                                                     |

Además, el baseline de accesibilidad registra las violaciones `serious`/`critical` actuales (contraste, `link-name`, `label`, `select-name`, `button-name`...). El test falla si aparece una regla nueva, si sube el número de nodos **o si baja** (hay que actualizar el baseline y celebrar el arreglo).

Ningún defecto tiene todavía issue en un tracker: las anotaciones dicen `PENDIENTE`. Al crearlos, sustituye el texto por el ID real.

## Estructura

```text
.
├── playwright.config.ts        # proyectos chromium/firefox/webkit (tests/e2e) + api (tests/api), Allure
├── allurerc.mjs                # reporte Allure 3 (salida, historial)
├── src/
│   ├── config/env.ts           # env tipado y validado (BASE_URL, ENV_NAME, LUMA_TEST_PASSWORD)
│   ├── screenplay/             # núcleo: Actor (attemptsTo / asks / sees), Ability, Task, Interaction, Question
│   ├── abilities/              # BrowseTheWeb, ManageBrowserStorage, InspectDataLayer (+ support/: seed, storage, dataLayer)
│   ├── ui/                     # Targets por pantalla: HeaderUI, HomeUI, CategoryUI, ProductUI, CartUI, CheckoutUI...
│   ├── interactions/           # Click, Enter, Select, Check, Press, Tab, Open, Resize
│   ├── tasks/                  # Navigate, Seed, Register, SignIn, AddToCart, RemoveFromCart, Checkout...
│   ├── questions/              # OrderSummary, CartLine, LastDialog, StoredSession, AnalyticsEvents...
│   ├── fixtures/               # actor `shopper` + user, thirdParty, knownDefect (mergeTests); api.ts
│   ├── data/                   # productos, precios (oráculo de totales), tipos y guards de localStorage, factories (faker)
│   ├── api/LumaSiteClient.ts   # cliente HTTP tipado del sitio
│   └── utils/                  # @step (clientes API), Allure, diálogos nativos, precios, axe, knownDefect, navegación
├── tests/
│   ├── api/                    # rutas y catálogo (sin navegador)
│   └── e2e/<feature>/          # incluye a11y/ y visual/
├── specs/                      # discovery, plan, evidencia (ARIA, capturas); drafts/ ignorado
├── .github/                    # workflow e2e.yml, scripts de plan y resumen, dependabot
├── AGENTS.md / CLAUDE.md       # instrucciones para agentes de IA
├── .mcp.json                   # servidor MCP de Playwright Test
└── .claude/                    # agentes, skills, reglas, comandos, hooks
```

Flujo de dependencias: `spec → fixtures → tasks | questions → interactions → ui → abilities → screenplay → utils`. `data` y `config` son hojas.

## Arquitectura Screenplay

### Qué es y por qué

**Screenplay** es un patrón de diseño para pruebas de aceptación que modela la prueba como lo que hace **una persona** con el sistema, en lugar de modelar **las páginas**. Sustituyó al Page Object Model de la primera versión de este repo por tres motivos:

- **Responsabilidad única**: en POM una clase de página mezclaba locators, acciones y lecturas, y crecía con cada test (`CheckoutPage` llegó a 156 líneas). En Screenplay cada pieza hace una sola cosa: los Targets localizan, las interacciones actúan, las tareas expresan intención y las preguntas leen.
- **Composición en vez de herencia**: una tarea se arma con otras tareas e interacciones (`Checkout.completeWith` = dirección + envío + pago + revisión + pedido). No hay `BasePage` ni jerarquías.
- **Specs que se leen como el escenario**: `shopper.attemptsTo(Navigate.toCart(), RemoveFromCart.theProduct('Sylvia Capri'))`. Además, cada actividad aparece como paso anidado en Allure sin escribir `test.step` a mano.

Es una **implementación propia y ligera** (unas 150 líneas en `src/screenplay` y `src/ui/Target.ts`), no Serenity/JS: no añade dependencias y conserva intactos Playwright Test, sus fixtures, el trace, las aserciones web-first y Allure 3.

### Conceptos

```text
                      ┌──────────────────────────── tests/e2e/*.spec.ts ───────────────────────────┐
                      │  shopper.attemptsTo(Tarea...)   shopper.asks(Pregunta)   shopper.sees(Target)│
                      └──────────────┬──────────────────────────┬──────────────────────┬────────────┘
                                     ▼                          ▼                      │
   Actor ──tiene──► Habilidades   Tareas  ──se componen de──► Interacciones          Preguntas
   (shopper)        BrowseTheWeb   (src/tasks)                 (src/interactions)     (src/questions)
                    ManageBrowserStorage                              │                      │
                    InspectDataLayer                                  └──── usan ───► Targets (src/ui) ◄──┘
                    (src/abilities)  ◄──────────── las interacciones y preguntas usan las habilidades
```

1. **Actor** (`src/screenplay/Actor.ts`): la persona que usa la tienda. La fixture `shopper` crea uno por test. Tiene tres verbos:
   - `attemptsTo(...actividades)`: ejecuta tareas o interacciones en orden, cada una dentro de un `test.step` titulado "Shopper <descripción>".
   - `asks(pregunta)`: devuelve un valor del sistema. No es un paso, porque `expect.poll` puede preguntar muchas veces.
   - `sees(target)`: devuelve el `Locator` de Playwright para usar aserciones web-first (`toBeVisible`, `toHaveText`...).
2. **Habilidades** (`src/abilities`): lo que el actor _puede_ hacer y con qué herramienta. `BrowseTheWeb` envuelve el `Page` y recuerda el texto del último `alert`/`confirm`; `ManageBrowserStorage` siembra y lee `localStorage` (Luma no tiene backend); `InspectDataLayer` lee `adobeDataLayer`. Las tareas nunca reciben un `page`: lo piden a la habilidad.
3. **Targets** (`src/ui/*UI.ts`): un elemento con nombre legible y su locator: `Target.the('the Add to Cart button').locatedBy(page => page.getByRole('button', { name: 'Add to Cart' }))`. Se agrupan por pantalla (`CartUI`, `CheckoutUI`, `HeaderUI`...). Los parametrizados son funciones (`CartUI.line(name)`). Solo localizan.
4. **Interacciones** (`src/interactions`): acciones genéricas de bajo nivel sobre un Target, sin conocimiento del negocio: `Click.on`, `Enter.theValue(v).into`, `Select.option(l).from`, `Check.the`, `Press.key`, `Tab.untilTheFocusReaches`, `Open.path`, `Resize.viewportTo`. `Click.on(t).acceptingTheDialog()` responde el diálogo nativo y guarda su texto.
5. **Tareas** (`src/tasks`): intención de negocio compuesta con `Task.where('descripción', ...actividades)`: `Navigate`, `Seed`, `Register`, `SignIn`, `SignOut`, `AddToCart`, `RemoveFromCart`, `Checkout`, `SubscribeToNewsletter`, `Search`, `OpenProduct`, `UpdateProfile`...
6. **Preguntas** (`src/questions`): leen el estado y lo devuelven, sin cambiarlo ni afirmar: `OrderSummary.of('cart').total()`, `CartLine.of(name).quantity()`, `LastDialog.message()`, `StoredSession.email()`, `AnalyticsEvents.named('purchase')`, `AccessibilityViolations.seriousAndCritical(...)`.
7. **El spec** solo habla con el actor y es el único sitio donde se afirma con `expect`.

### Ejemplo

```typescript
import { test, expect } from '@fixtures';
import { LastDialog, OrderSummary } from '@questions';
import { Navigate, RemoveFromCart, Seed } from '@tasks';
import { CartUI, HeaderUI } from '@ui';

test(
  'LUMA-14 removing a line recalculates totals and the badge',
  { tag: ['@regression'] },
  async ({ shopper }) => {
    await shopper.attemptsTo(Seed.cart([{ product: sylvia }, { product: portia }]), Navigate.toCart());

    await shopper.attemptsTo(RemoveFromCart.theProduct(sylvia.name));

    expect(await shopper.asks(LastDialog.message())).toBe('Remove this item from your cart?');
    await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
    await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');
    await expect.poll(() => shopper.asks(OrderSummary.of('cart').total())).toBe(expected.total);
  },
);
```

### Reglas que lo protegen

- ESLint prohíbe importar `expect` en `src/screenplay`, `abilities`, `interactions`, `tasks`, `questions` y `ui`, y prohíbe `@playwright/test` en los specs E2E.
- El hook `.claude/hooks/playwright-guard.js` señala selectores, `page`, `new Actor` o internals (`abilityTo`, `performAs`, `answeredBy`) en un spec, y cualquier archivo nuevo en `src/pages`/`src/components`.

### Cómo añadir una pantalla

1. Targets en `src/ui/<Pantalla>UI.ts` y exportarlos en `src/ui/index.ts`.
2. Tareas en `src/tasks/<Feature>.ts` (con interacciones existentes; una interacción nueva solo si es genérica).
3. Preguntas en `src/questions` para los valores que el spec necesita comparar.
4. Spec con `shopper`. Atajo: `/qa-page <Pantalla> <ruta>` (agente `screenplay-architect`) y después `/qa-test`.

### Reporte

Los pasos del reporte salen solos con el nombre del actor ("Shopper adds the product to the cart (size M)" → "Shopper clicks on the Add to Cart button and accepts the dialog"). Contraseñas y datos de tarjeta se enmascaran en los títulos.

## Scripts

| Script                                                             | Qué hace                                                                    |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `npm test`                                                         | Toda la suite (3 navegadores + api)                                         |
| `npm run test:smoke` / `test:regression`                           | Filtra por tag                                                              |
| `npm run test:chromium` / `test:headed` / `test:debug` / `test:ui` | Ejecución local y depuración                                                |
| `npm run test:flaky -- <spec>`                                     | 10 repeticiones sin retries                                                 |
| `npm run test:changed` / `test:last-failed`                        | Solo lo cambiado / lo que falló                                             |
| `npm run report`                                                   | `allure generate` + `allure open`                                           |
| `npm run verify`                                                   | typecheck (strict + `noUncheckedIndexedAccess`) + ESLint + listado de tests |
| `npm run format`                                                   | Prettier (CI lo comprueba con `prettier --check`)                           |
| `npm run clean`                                                    | Borra resultados y reportes                                                 |

## CI: GitHub Actions

`.github/workflows/e2e.yml`, con acciones fijadas por SHA, Node 26, `permissions: contents: read` y `persist-credentials: false`.

| Evento                           | Qué corre                                                                                                                                                                     |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pull_request`                   | `@smoke` en chromium + api                                                                                                                                                    |
| `push` a `main`                  | Suite completa: 3 navegadores × 2 shards + api, reporte Allure con historial publicado en GitHub Pages                                                                        |
| `schedule`                       | Igual que `push`, cada noche a las 05:00 UTC                                                                                                                                  |
| **`workflow_dispatch` (manual)** | Desde **Actions → E2E Tests → Run workflow**: navegadores (`all`/`chromium`/`firefox`/`webkit`), filtro `grep`, shards (1/2/4), `base_url`, incluir api y publicar el reporte |

Jobs: `verify` (typecheck, lint, prettier) → `plan` (matriz según evento e inputs, validados) → `api` y `test` (matriz) → `report` (Allure fusionado, resumen en el job y control de calidad) → `deploy-report`.

Controles contra falsos verdes: el job `report` falla si el run ejecutó 0 tests, y en `push`/`schedule` también si alguna celda quedó vacía. Avisa si hay tests omitidos en chromium.

Notas:

- **Reporte público**: GitHub Pages publica el reporte Allure en <https://fecorrea91.github.io/Test_ecomerce_IA/>. Cualquiera puede verlo, así que no adjuntes datos sensibles (la suite no lo hace: la contraseña nunca se adjunta).
- **Baselines visuales en Linux**: solo hay baselines `chromium-win32`. En CI (Linux) los tests visuales se omiten con un aviso hasta que se generen con el contenedor oficial (comando en la cabecera de `tests/e2e/visual/home.visual.spec.ts`) y se suban.
- Variables opcionales del repo: `vars.BASE_URL` y `vars.ENV_NAME`. La contraseña de prueba tiene un valor por defecto ficticio (`LUMA_TEST_PASSWORD`); no hace falta ningún secreto.
- Dependabot actualiza npm y las acciones cada semana.

## Convenciones clave

- Los specs importan `test` y `expect` desde `@fixtures`, usan solo el actor `shopper` (`attemptsTo`, `asks`, `sees`) y no contienen selectores ni `page`.
- Los locators viven solo en Targets de `src/ui` (`getByRole` > `getByLabel` > `getByTestId` > CSS justificado). Luma no tiene `data-test` y muchos inputs carecen de `label` (defecto a11y), así que parte de los locators son `#id` con comentario de motivo.
- Cada test lleva `@smoke` o `@regression`, tag de feature, ID `LUMA-xx` en el título y `allureMeta` (`tms`, `owner`, `story`, `severity`).
- Prohibido `waitForTimeout`, `networkidle`, XPath y `test.only`. ESLint lo verifica y el hook de Claude lo señala.
- Los diálogos nativos se manejan con `Click.on(target).acceptingTheDialog()` (sobre `handleDialogDuring`) y su texto se lee con `LastDialog.message()`. Se propaga el error real de la acción y falla con un mensaje explícito si el diálogo no aparece.

## Capa de Claude Code

Todo vive en `.claude/` y se versiona con el proyecto. La matriz **tarea → agente → comando**, priorizada (P0 bloqueante → P3 mantenimiento) y con reglas de desempate, está en [`.claude/rules/common/agents.md`](.claude/rules/common/agents.md).

Flujo típico para automatizar una feature con los agentes:

```text
/qa-plan o /qa-explore → /qa-api (si no necesita UI) → /qa-page → /qa-test → /qa-review → /qa-run → /qa-heal o /qa-flaky si algo falla
```

### Comandos

| Comando                    | Agente                    | Uso                                                       |
| -------------------------- | ------------------------- | --------------------------------------------------------- |
| `/qa-plan <historia>`      | `qa-planner`              | Plan de pruebas priorizado por riesgo                     |
| `/qa-explore <flujo>`      | `playwright-test-planner` | Explora la app en vivo (MCP) y guarda el plan en `specs/` |
| `/qa-heal [spec]`          | `playwright-test-healer`  | Depura y repara tests rotos, corrigiendo Targets o tareas |
| `/qa-page <Nombre> <ruta>` | `screenplay-architect`    | UI map (Targets), tareas y preguntas de una pantalla      |
| `/qa-test <escenario>`     | `qa-test-writer`          | Spec con Allure, ejecutado y estabilizado                 |
| `/qa-run [@tag\|ruta]`     | `allure-report-analyst`   | Ejecutar + informe de triage                              |
| `/qa-flaky <spec>`         | `flaky-test-hunter`       | Causa raíz de un test intermitente                        |
| `/qa-review`               | `qa-code-reviewer`        | Revisión antes del PR                                     |
| `/qa-api <escenario>`      | `api-test-writer`         | Tests de API y clientes tipados                           |
| `/qa-data <necesidad>`     | `test-data-engineer`      | Factories y datos aislados por test                       |
| `/qa-visual <pantalla>`    | `visual-a11y-tester`      | Regresión visual y accesibilidad                          |
| `/qa-ci <cambio>`          | `ci-pipeline-engineer`    | Pipeline de GitHub Actions                                |
| `/jira <ticket>`           | —                         | Leer un ticket y derivar escenarios                       |
| `/build-fix`               | `build-error-resolver`    | Errores de TypeScript                                     |
| `/refactor-clean`          | `refactor-cleaner`        | Código muerto                                             |
| `/pr`, `/code-review <PR>` | —                         | Abrir y revisar PRs                                       |

### Qué hizo cada agente en este proyecto

Sacado de los informes que cada agente entregó en las sesiones de Claude Code que construyeron la suite (26 invocaciones, 22 y 23 de diciembre de 2026). En orden de intervención:

| Agente                               | Para qué sirve                                                 | Qué hizo en este proyecto                                                                                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `qa-planner`                         | Plan de pruebas priorizado por riesgo a partir de una historia | Escribió `specs/luma.plan.md` desde la exploración: escenarios LUMA-xx con prioridad, tags y datos, en tres niveles (HTTP, UI con estado sembrado y journey completo solo para `@smoke`). Lo que no pudo confirmar lo dejó como pregunta abierta. |
| `playwright-test-planner`            | Explorar la app en vivo con el navegador (MCP)                 | Se lanzó para cerrar las preguntas abiertas del plan y no pudo: el `.env` local apuntaba a otra app y la semilla no abría Luma. No inventó respuestas ni tocó archivos. De ahí sale la nota sobre `BASE_URL` de «Inicio rápido».                  |
| `pom-architect` (retirado)           | Capa de pantallas de la primera versión                        | Creó 7 páginas, 3 componentes y los helpers de diálogos y precios. Después aplicó la revisión: los diálogos propagan el error real de la acción y `parsePrice` falla si no hay precio. Lo sustituyó Screenplay.                                   |
| `test-data-engineer` (×2)            | Datos de prueba, factories y aislamiento                       | Creó productos, precios, factories con faker y la siembra de `localStorage`. En la segunda ronda separó las fixtures y añadió validadores de la forma de `localStorage` cuyos errores no muestran contraseñas.                                    |
| `api-test-writer`                    | Tests HTTP y clientes tipados                                  | Creó `LumaSiteClient` y los 21 tests de API (rutas y contrato del catálogo): 105/105 con `--repeat-each=5`. Rompió dos aserciones a propósito para verlas fallar.                                                                                 |
| `qa-test-writer` (×3)                | Specs con Allure y tags                                        | Dos en paralelo: compra (14 escenarios) y auth, home, catálogo y analítica (18 escenarios en 31 tests, 93/93 con `--repeat-each=3`). En la segunda ronda creó `markKnownDefect`.                                                                  |
| `visual-a11y-tester` (×2)            | Regresión visual y accesibilidad (axe, WCAG 2.2 AA)            | Añadió axe en 5 páginas y 2 capturas de referencia. En la segunda ronda pasó a una línea base exacta de nodos por regla y página: el test falla si el número sube y también si baja.                                                              |
| `flaky-test-hunter` (×2)             | Causa raíz de la intermitencia                                 | Encontró que el _prehiding_ de Adobe dejaba la página invisible 3 s y lo neutralizó en la fixture. Arregló una carrera entre lecturas y navegación en webkit (80/80) y dejó a11y solo en chromium.                                                |
| `ci-pipeline-engineer` (×2)          | GitHub Actions                                                 | Reescribió el workflow para Luma: matriz por evento, sharding y Allure con historial en Pages. Después añadió controles contra falsos verdes (0 tests ejecutados = fallo), `persist-credentials: false` y `prettier --check`.                     |
| `qa-code-reviewer` (×2)              | Revisión de specs y de la capa de pantallas                    | Primero detectó que `test.fail()` aceptaba fallos por cualquier causa, de donde salió `markKnownDefect`. Después revisó la migración a Screenplay: mismas aserciones en los 12 specs y nada crítico ni alto.                                      |
| `silent-failure-hunter`              | Tests que pasan sin verificar nada                             | Revisó los 15 `test.fail()` y todos los `expect.poll`. Confirmó el problema de los defectos conocidos y señaló puntos débiles en diálogos y líneas base de accesibilidad.                                                                         |
| `typescript-reviewer`                | Revisión del código de infraestructura                         | Encontró 3 problemas altos, entre ellos una promesa sin manejar en el helper de diálogos, y recomendó endurecer `tsconfig`.                                                                                                                       |
| `security-reviewer` (×2)             | Secretos, artefactos y CI                                      | Antes del primer commit: 0 secretos y 18 vulnerabilidades transitivas en `npm audit`, hoy en 0. Antes de hacer público el repo: sin bloqueos; `.gitignore` cubre `.env`, sesiones y reportes, y los datos de prueba son ficticios.                |
| `build-error-resolver`               | Errores de TypeScript                                          | Activó `noUncheckedIndexedAccess` y `noImplicitReturns` y corrigió los 15 errores resultantes sin usar `!`.                                                                                                                                       |
| `refactor-cleaner`                   | Código muerto                                                  | Eliminó exports y un archivo sin uso, hizo privados 43 locators y descartó los falsos positivos de knip y depcheck.                                                                                                                               |
| `allure-report-analyst`              | Ejecución y triage                                             | Ejecutó la suite completa (195 tests en 4 proyectos) y clasificó los fallos por causa: chromium y api en verde, timeouts de axe en firefox por CPU y una carrera en webkit. Esos dos casos pasaron a `flaky-test-hunter`.                         |
| Agente general (sesión de migración) | Documentación y configuración de `.claude/`                    | Pasó la documentación y la configuración de `.claude/` a Screenplay: creó `screenplay-architect`, la skill y la regla `playwright-screenplay`, y retiró las de POM.                                                                               |

- **La migración del código a Screenplay** (núcleo, 3 habilidades, 11 grupos de Targets, tareas y preguntas) la hizo Claude Code directamente, sin un agente. La revisaron `qa-code-reviewer` y `security-reviewer`.
- **Todavía sin usar en este proyecto**: `screenplay-architect` (se creó en la migración), `playwright-test-generator` y `playwright-test-healer`.

Desempates: falla siempre → `playwright-test-healer`; falla a veces → `flaky-test-hunter`. Hay historia → `qa-planner`; solo URL → `playwright-test-planner`. Se puede validar por API → `api-test-writer` antes que UI.

### Playwright Test Agents (MCP)

Los agentes oficiales de Playwright (planner, generator y healer) controlan un navegador real con el servidor MCP `playwright-test` (`.mcp.json`, que usa la versión de Playwright del proyecto):

1. **Planner** explora la app desde `tests/e2e/seed.spec.ts` y guarda `specs/<feature>.plan.md`.
2. **Generator** graba cada escenario como borrador en `specs/drafts/` (ignorado por git, ESLint y Playwright).
3. **qa-test-writer** pasa el borrador a un spec Screenplay (Targets, tareas y preguntas).
4. **Healer** depura los tests que fallan y corrige en la capa correcta.

Comprueba con `/mcp` que `playwright-test` está conectado. El servidor lee `BASE_URL` del `.env`: si la semilla no encuentra el título de Luma, revisa ese valor y reconecta.

### Skills, reglas y hooks

| Tipo           | Contenido                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Skills** (8) | `playwright-screenplay`, `allure-reporting`, `playwright-stability`, `playwright-api-testing`, `test-data-management`, `visual-a11y-testing`, `playwright-ci`, `playwright-trace`                       |
| **Reglas**     | `playwright-screenplay`, `typescript-style`, `qa-security` + `common/{agents,testing,development-workflow,git-workflow}`                                                                                |
| **Hooks**      | `playwright-guard.js`: señala antipatrones de Playwright/Screenplay en cada archivo editado. `secrets-guard.js`: bloquea lecturas, comandos y búsquedas sobre `.env*` (salvo `.env.example`) y `.auth/` |

## Adaptar a otra aplicación

1. `cp .env.example .env` y cambia `BASE_URL`; ajusta `testIdAttribute` en `playwright.config.ts` si tu app usa `data-testid`.
2. Conserva `src/screenplay`, `src/interactions` y `BrowseTheWeb`; sustituye `src/ui/*` (salvo `Target.ts`), `src/tasks/*`, `src/questions/*`, `src/data/*`, las habilidades propias de Luma (`ManageBrowserStorage`, `InspectDataLayer`) y `tests/*`.
3. Usa `/qa-plan` o `/qa-explore`, después `/qa-page`, `/qa-test` y `/qa-review`.
4. CI: define `vars.BASE_URL`, `vars.ENV_NAME` y los secretos.
5. `npm ci && npx playwright install && npm run verify && npm run test:smoke`.

## Licencias de terceros

Parte de los agentes, skills y reglas de `.claude/` derivan de un proyecto con licencia MIT. Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
