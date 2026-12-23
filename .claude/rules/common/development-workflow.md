# Flujo de trabajo de automatización

> Extiende [common/git-workflow.md](./git-workflow.md).

## Flujo por feature

0. **Investigar y reutilizar**
   - Revisa Targets (`src/ui`), interacciones, tareas, preguntas, habilidades, fixtures y datos existentes antes de crear nada.
   - Ante dudas de API, consulta la documentación oficial de la versión instalada (`playwright.dev/docs`, `allurereport.org/docs`) en vez de suponer.
   - Si falta una utilidad (fechas, datos falsos, clientes API), busca una librería probada antes de escribirla.

1. **Planificar pruebas**: `/qa-plan` (agente `qa-planner`). Escenarios, prioridad, tags, datos y cambios en la capa Screenplay (Targets, tareas, preguntas). Esperar confirmación.

2. **Modelar pantallas**: `/qa-page` (agente `screenplay-architect`) para cada pantalla nueva: UI map con Targets, tareas y preguntas.

3. **Automatizar**: `/qa-test` (agente `qa-test-writer`).
   - Ver cada test fallar una vez (romper la aserción) para confirmar que verifica algo.
   - `--repeat-each=5` en verde antes de darlo por estable.

4. **Revisar**: `/qa-review` (agente `qa-code-reviewer`). Resolver CRÍTICO y ALTO; MEDIO cuando sea posible.

5. **Commit y push**: conventional commits (`test:`, `feat:`, `fix:`, `ci:`). Ver [git-workflow.md](./git-workflow.md).

6. **Antes de pedir revisión**
   - `npm run verify` en verde y CI pasando.
   - Sin `test.only`, `page.pause()` ni `fixme` sin issue.
   - Rama actualizada con la rama destino.
