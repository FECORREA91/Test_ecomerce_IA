# Orquestación de agentes

Los agentes viven en `.claude/agents/` y se invocan con la herramienta Agent por su nombre (`subagent_type: "qa-test-writer"`). Cada tarea tiene **un agente responsable**; los demás solo intervienen por derivación.

## Matriz tarea → agente (por prioridad)

**P0: bloquea la suite o el merge.** Se atiende antes que cualquier otra cosa.

| Tarea                                                  | Agente                 | Comando      |
| ------------------------------------------------------ | ---------------------- | ------------ |
| `npm run verify` / typecheck roto                      | build-error-resolver   | `/build-fix` |
| Test roto de forma determinista (UI cambiada, locator) | playwright-test-healer | `/qa-heal`   |
| Credenciales, adjuntos o flujos mutantes en el diff    | security-reviewer      | —            |

**P1: ciclo de automatización.** Es el trabajo diario, en este orden.

| Tarea                                                  | Agente                                                        | Comando                             |
| ------------------------------------------------------ | ------------------------------------------------------------- | ----------------------------------- |
| 1. Plan desde historia, ticket o código                | qa-planner                                                    | `/qa-plan` (o `/jira` → `/qa-plan`) |
| 1b. Plan explorando la app en vivo (sin documentación) | playwright-test-planner                                       | `/qa-explore`                       |
| 2. Escenario validable sin UI                          | api-test-writer                                               | `/qa-api`                           |
| 3. Pantalla nueva: UI map, tareas y preguntas          | screenplay-architect                                          | `/qa-page`                          |
| 4. Datos propios o colisiones en paralelo              | test-data-engineer                                            | `/qa-data`                          |
| 5. Escribir specs                                      | qa-test-writer (borrador opcional: playwright-test-generator) | `/qa-test`                          |
| 6. Revisar antes del PR                                | qa-code-reviewer                                              | `/qa-review`                        |
| 7. Ejecutar y hacer triage                             | allure-report-analyst                                         | `/qa-run`                           |

**P2: salud de la suite.**

| Tarea                                          | Agente                | Comando      |
| ---------------------------------------------- | --------------------- | ------------ |
| Test intermitente                              | flaky-test-hunter     | `/qa-flaky`  |
| Test sospechosamente verde, aserciones vacías  | silent-failure-hunter | —            |
| Workflow de CI, suite lenta, fallo solo en CI  | ci-pipeline-engineer  | `/qa-ci`     |
| Regresión visual y accesibilidad (WCAG 2.2 AA) | visual-a11y-tester    | `/qa-visual` |

**P3: mantenimiento del framework.**

| Tarea                                                                                                                         | Agente              | Comando           |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------- |
| Código de infraestructura TS (`src/config`, `src/fixtures`, `src/utils`, `src/api`, `src/screenplay`, `src/abilities`, hooks) | typescript-reviewer | —                 |
| Targets, tareas, preguntas, helpers o dependencias sin uso                                                                    | refactor-cleaner    | `/refactor-clean` |

## Desempates

- **Roto vs intermitente**: falla siempre → `playwright-test-healer`; pasa y falla sin cambios → `flaky-test-hunter`.
- **Plan**: hay historia o ticket → `qa-planner`; solo hay una URL → `playwright-test-planner`.
- **API antes que UI**: si `qa-planner` marca un escenario como "API", va a `api-test-writer`, no a `qa-test-writer`.
- **Revisión**: specs, Targets (`src/ui`), interacciones, tareas, preguntas y la fixture `shopper` → `qa-code-reviewer`; el resto del código TS → `typescript-reviewer`; secretos y artefactos → `security-reviewer`.
- **Borradores**: `playwright-test-generator` nunca escribe en `tests/`; su salida va a `specs/drafts/` y la promueve `qa-test-writer`.
- **Healer**: corrige en el Target (`src/ui`) o la tarea afectada y nunca afloja aserciones; si la app está mal, reporta.

## Uso inmediato (sin que el usuario lo pida)

1. Feature nueva a automatizar → **qa-planner**
2. Spec, Target, tarea o pregunta recién escritos → **qa-code-reviewer**
3. Tras ejecutar la suite → **allure-report-analyst**
4. Cambio en `.github/workflows/` → **ci-pipeline-engineer**
5. Cambio en `src/config/env.ts`, adjuntos de Allure o `.gitignore` → **security-reviewer**

## Ejecución en paralelo

Lanza en paralelo las tareas independientes (p. ej. revisar specs de features distintas, o `qa-code-reviewer` + `security-reviewer` sobre el mismo diff).

## Contrato de delegación

1. **Tu mensaje final ES el entregable.** Nunca termines con "esperando a los agentes": recoge sus resultados primero.
2. **Si delegas, integras.** Espera, combina y devuelve.
3. **Descompón solo si no cabe en un contexto.** No re-delegues una tarea ya del tamaño de un agente.
