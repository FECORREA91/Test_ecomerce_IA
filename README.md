# Luma QA Automation

Framework de automatización de QA con **Playwright + TypeScript**, arquitectura **Page Object Model** y reportería **Allure 3**, aplicado a la tienda demo **[Luma](https://luma.enablementadobe.com)**. Incluye una capa de **Claude Code** (agentes, skills, reglas, comandos y hooks) especializada en este stack, que se usó de punta a punta para construir y revisar la suite.

## App bajo prueba

Luma es un sitio **estático**: no hay backend. El carrito, los usuarios, la sesión y los pedidos viven en `localStorage`, los resultados se comunican con `alert()`/`confirm()` nativos y la analítica se publica en `adobeDataLayer`. Eso define la estrategia:

- **Aislamiento por siembra**: cada test prepara su estado con la fixture `seed` (`addInitScript` antes de cargar la página). No hay login compartido ni `storageState`.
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

### Resultados (2026-12-22)

Ejecución final sin reintentos (`--retries=0`):

| Proyecto | Resultado                                                                   |
| -------- | --------------------------------------------------------------------------- |
| chromium | 58/58 en verde (12 son defectos conocidos que fallan por la causa esperada) |
| firefox  | 51 en verde, 7 omitidos (a11y y visual solo corren en chromium)             |
| webkit   | 51 en verde, 7 omitidos                                                     |
| api      | 21/21 en verde (`--repeat-each=5`: 105/105)                                 |

Cada test nuevo se vio fallar al menos una vez (aserción o precondición rota a propósito) antes de darlo por bueno. Los specs de compra se repitieron con `--repeat-each=3` y analytics en webkit con `--repeat-each=10` (80/80).

**Workers en local**: con 4 workers en una máquina de 8 hilos, Firefox satura la CPU y aparecen timeouts no deterministas (medido: 3-9 fallos de 50 con 4 workers, 50/50 con 2). CI usa 2 workers por celda. En local, para firefox/webkit: `npx playwright test --project=firefox --workers=2`.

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
│   ├── pages/                  # BasePage + Home, Category, Product, Cart, Checkout, OrderConfirmation, Account
│   ├── components/             # Header, SignInModal, ProductCard, OrderSummary
│   ├── fixtures/               # page objects + thirdParty, seed, dataLayer, storage, user (mergeTests)
│   ├── data/                   # productos, precios (oráculo de totales), tipos y guards de localStorage, factories (faker)
│   ├── api/LumaSiteClient.ts   # cliente HTTP tipado del sitio
│   └── utils/                  # @step, Allure, diálogos nativos, precios, axe, knownDefect, navegación
├── tests/
│   ├── api/                    # rutas y catálogo (sin navegador)
│   └── e2e/<feature>/          # incluye a11y/ y visual/
├── specs/                      # discovery, plan, evidencia (ARIA, capturas); drafts/ ignorado
├── .github/                    # workflow e2e.yml, scripts de plan y resumen, dependabot
├── AGENTS.md / CLAUDE.md       # instrucciones para agentes de IA
├── .mcp.json                   # servidor MCP de Playwright Test
└── .claude/                    # agentes, skills, reglas, comandos, hooks
```

Flujo de dependencias: `spec → fixtures → pages → components → utils`. `data` y `config` son hojas.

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

- **Reporte público**: GitHub Pages publica el reporte Allure. En un repo público, cualquiera puede verlo. No adjuntes datos sensibles (la suite no lo hace: la contraseña nunca se adjunta).
- **Baselines visuales en Linux**: solo hay baselines `chromium-win32`. En CI (Linux) los tests visuales se omiten con un aviso hasta que se generen con el contenedor oficial (comando en la cabecera de `tests/e2e/visual/home.visual.spec.ts`) y se suban.
- Variables opcionales del repo: `vars.BASE_URL` y `vars.ENV_NAME`. La contraseña de prueba tiene un valor por defecto ficticio (`LUMA_TEST_PASSWORD`); no hace falta ningún secreto.
- Dependabot actualiza npm y las acciones cada semana.

## Convenciones clave

- Los specs importan `test` y `expect` desde `@fixtures` y no contienen selectores.
- Los page objects exponen locators `readonly` (`getByRole` > `getByLabel` > `getByTestId` > CSS justificado) y acciones con `@step`. Nunca afirman. Luma no tiene `data-test` y muchos inputs carecen de `label` (defecto a11y), así que parte de los locators son `#id` con comentario de motivo.
- Cada test lleva `@smoke` o `@regression`, tag de feature, ID `LUMA-xx` en el título y `allureMeta` (`tms`, `owner`, `story`, `severity`).
- Prohibido `waitForTimeout`, `networkidle`, XPath y `test.only`. ESLint lo verifica y el hook de Claude lo señala.
- Los diálogos nativos se manejan con `handleDialogDuring`, que propaga el error real de la acción y falla con un mensaje explícito si el diálogo no aparece.

## Capa de Claude Code

Todo vive en `.claude/` y se versiona con el proyecto. La matriz **tarea → agente → comando**, priorizada (P0 bloqueante → P3 mantenimiento) y con reglas de desempate, está en [`.claude/rules/common/agents.md`](.claude/rules/common/agents.md).

### Comandos

| Comando                    | Agente                    | Uso                                                       |
| -------------------------- | ------------------------- | --------------------------------------------------------- |
| `/qa-plan <historia>`      | `qa-planner`              | Plan de pruebas priorizado por riesgo                     |
| `/qa-explore <flujo>`      | `playwright-test-planner` | Explora la app en vivo (MCP) y guarda el plan en `specs/` |
| `/qa-heal [spec]`          | `playwright-test-healer`  | Depura y repara tests rotos, corrigiendo en el POM        |
| `/qa-page <Nombre> <ruta>` | `pom-architect`           | Page Object nuevo + fixture                               |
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

### Cómo se construyó esta suite con los agentes

| Fase          | Agente                                                                                  | Resultado                                                                                                            |
| ------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Exploración   | navegador MCP                                                                           | `specs/luma.discovery.md`, evidencia y primeros defectos                                                             |
| Plan          | `qa-planner`                                                                            | 33 escenarios priorizados (luego 34)                                                                                 |
| API           | `api-test-writer`                                                                       | `LumaSiteClient`, 21 tests de rutas y catálogo                                                                       |
| POM           | `pom-architect`                                                                         | 7 páginas, 4 componentes, helpers de diálogos y precios                                                              |
| Datos         | `test-data-engineer`                                                                    | Siembra de `localStorage`, factories, data layer, guards de forma                                                    |
| Specs         | `qa-test-writer`                                                                        | Journeys de compra, auth, home, catálogo, analítica; `markKnownDefect`                                               |
| Visual y a11y | `visual-a11y-tester`                                                                    | axe con baseline de nodos, 2 baselines visuales                                                                      |
| Estabilidad   | `flaky-test-hunter`                                                                     | Causa raíz del _prehiding_ de Adobe y de la carrera navegación/`evaluate` en webkit                                  |
| CI            | `ci-pipeline-engineer`                                                                  | Workflow con dispatch manual, sharding, Allure en Pages                                                              |
| Revisión      | `qa-code-reviewer`, `typescript-reviewer`, `silent-failure-hunter`, `security-reviewer` | 2 rondas de arreglos: defectos verificados por causa, diálogos, validación de `localStorage`, 0 vulnerabilidades npm |
| Mantenimiento | `build-error-resolver`, `refactor-cleaner`                                              | `noUncheckedIndexedAccess`, 43 locators privatizados, código muerto fuera                                            |
| Triage        | `allure-report-analyst`                                                                 | Ejecución completa clasificada por causa raíz                                                                        |

### Playwright Test Agents (MCP)

Los agentes oficiales (planner, generator, healer) controlan un navegador real con el servidor MCP `playwright-test` (`.mcp.json`, usa la versión de Playwright del proyecto):

1. **Planner** explora la app desde `tests/e2e/seed.spec.ts` y guarda `specs/<feature>.plan.md`.
2. **Generator** graba cada escenario como borrador en `specs/drafts/` (ignorado por git, ESLint y Playwright).
3. **qa-test-writer** promueve el borrador a un spec POM.
4. **Healer** depura los tests que fallan y corrige en la capa correcta.

Comprueba con `/mcp` que `playwright-test` está conectado. El servidor lee `BASE_URL` del `.env`: si la semilla falla al buscar el título de Luma, revisa ese valor y reconecta.

### Inventario

| Tipo                           | Contenido                                                                                                                                                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Playwright Test Agents** (3) | `playwright-test-planner`, `playwright-test-generator`, `playwright-test-healer`                                                                                                                         |
| **Agentes QA** (10)            | `qa-planner`, `pom-architect`, `qa-test-writer`, `qa-code-reviewer`, `flaky-test-hunter`, `allure-report-analyst`, `api-test-writer`, `test-data-engineer`, `visual-a11y-tester`, `ci-pipeline-engineer` |
| **Agentes de soporte** (5)     | `security-reviewer`, `silent-failure-hunter`, `typescript-reviewer`, `build-error-resolver`, `refactor-cleaner`                                                                                          |
| **Skills** (8)                 | `playwright-pom`, `allure-reporting`, `playwright-stability`, `playwright-api-testing`, `test-data-management`, `visual-a11y-testing`, `playwright-ci`, `playwright-trace`                               |
| **Reglas**                     | `playwright-pom`, `typescript-style`, `qa-security` + `common/{agents,testing,development-workflow,git-workflow}`                                                                                        |
| **Hooks**                      | `playwright-guard.js`: señala antipatrones de Playwright/POM en cada archivo editado. `secrets-guard.js`: bloquea lecturas, comandos y búsquedas sobre `.env*` (salvo `.env.example`) y `.auth/`         |

## Adaptar a otra aplicación

1. `cp .env.example .env` y cambia `BASE_URL`; ajusta `testIdAttribute` en `playwright.config.ts` si tu app usa `data-testid`.
2. Sustituye `src/pages/*` (salvo `BasePage.ts`), `src/components/*`, `src/data/*`, las fixtures `seed`/`storage`/`dataLayer` y `tests/*`.
3. Usa `/qa-plan` o `/qa-explore`, después `/qa-page`, `/qa-test` y `/qa-review`.
4. CI: define `vars.BASE_URL`, `vars.ENV_NAME` y los secretos.
5. `npm ci && npx playwright install && npm run verify && npm run test:smoke`.

## Licencias de terceros

Parte de los agentes, skills y reglas de `.claude/` derivan de un proyecto con licencia MIT. Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
