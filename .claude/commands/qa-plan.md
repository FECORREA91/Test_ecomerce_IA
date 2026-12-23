---
description: Genera un plan de pruebas priorizado para una feature o historia de usuario, sin escribir código.
argument-hint: <historia de usuario, criterios de aceptación o nombre de la feature>
---

# /qa-plan

Usa el agente `qa-planner` para diseñar el plan de pruebas de:

$ARGUMENTS

1. Lee los UI maps (`src/ui`), tareas, preguntas y specs existentes para no duplicar cobertura.
2. Devuelve la tabla de escenarios (ID, tipo, prioridad, tags, datos), las etiquetas de Allure y los cambios necesarios en la capa Screenplay (Targets, tareas, preguntas).
3. Lista las preguntas abiertas sobre criterios ambiguos.
4. **Espera la confirmación del usuario** antes de automatizar. El siguiente paso sugerido es `/qa-page` (si faltan pantallas) y luego `/qa-test`.
