---
description: Crea la capa Screenplay de una pantalla nueva (UI map con Targets, tareas y preguntas) y la registra en los barrels.
argument-hint: <NombrePantalla> <ruta o URL> [descripción de la pantalla]
---

# /qa-page

Usa el agente `screenplay-architect` con la skill `playwright-screenplay` para crear:

$ARGUMENTS

1. Revisa `src/ui/`, `src/tasks/`, `src/questions/` y `src/interactions/` para reutilizar lo existente.
2. Si la ruta es accesible, identifica roles, labels y atributos `data-test` de la pantalla.
3. Crea `src/ui/<Nombre>UI.ts` con los Targets (o amplía un UI map compartido si es una zona común).
4. Crea las tareas (`src/tasks/<Feature>.ts`) y preguntas (`src/questions/`) que la pantalla necesita, y añade `Navigate.to<Pantalla>()` si tiene ruta propia. Exporta todo en los barrels.
5. Si hace falta una habilidad nueva, créala en `src/abilities/` y regístrala en `whoCan(...)` de la fixture `shopper`.
6. Ejecuta `npm run typecheck && npm run lint` y corrige errores.
7. Muestra el UI map final, las tareas y preguntas creadas y los Targets que quedaron con CSS, con su justificación.
