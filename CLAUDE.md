# CLAUDE.md

Guía para Claude Code en este repositorio de automatización de QA. Las reglas comunes a cualquier agente (proyecto, comandos, arquitectura, reglas obligatorias y definición de terminado) están en `AGENTS.md`:

@AGENTS.md

Detalle en `.claude/rules/` y en las skills `playwright-screenplay`, `allure-reporting`, `playwright-stability`, `playwright-api-testing`, `visual-a11y-testing`, `test-data-management`, `playwright-ci` y `playwright-trace`.

## Agentes y comandos

La matriz **tarea → agente → comando**, priorizada (P0 bloqueante → P3 mantenimiento) y con reglas de desempate, está en `.claude/rules/common/agents.md`. Flujo típico:

`/qa-plan` o `/qa-explore` → `/qa-api` (si no necesita UI) → `/qa-page` → `/qa-test` → `/qa-review` → `/qa-run` → `/qa-heal` o `/qa-flaky` si algo falla.

Git y PRs: `/pr` para abrir un PR, `/code-review <PR>` para revisarlo.

## Playwright Test Agents (MCP)

Los agentes `playwright-test-planner`, `playwright-test-generator` y `playwright-test-healer` son los oficiales de Playwright (`npx playwright init-agents --loop=claude`), con una sección final "Convenciones de este repo" que los adapta a Screenplay (Targets en `src/ui`, tareas y preguntas; el healer corrige Targets y nunca afloja aserciones). Usan el servidor MCP `playwright-test` de `.mcp.json`, que ejecuta la versión de Playwright instalada en el proyecto.

Si los regeneras con `init-agents`, vuelve a añadir esa sección y restaura `.mcp.json` (el comando lo sobrescribe con `npx`).

## Guardas automáticas (hooks)

- `secrets-guard.js` (PreToolUse): bloquea lecturas, comandos de shell y búsquedas que tocan `.env*` (salvo `.env.example`) o `.auth/`.
- `playwright-guard.js` (PostToolUse): señala antipatrones de Playwright/Screenplay en cada archivo editado o generado. Si salta, corrige antes de seguir.
