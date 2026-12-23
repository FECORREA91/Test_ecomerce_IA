---
description: Revisa los cambios de automatización (specs, Targets, tareas, preguntas, fixtures) antes de un commit o PR.
argument-hint: '[rama o rango de commits; por defecto, cambios sin commitear]'
---

# /qa-review

Usa el agente `qa-code-reviewer` sobre $ARGUMENTS (si está vacío: `git diff` + `git diff --staged`).

1. Ejecuta `npm run typecheck` y `npm run lint`.
2. Aplica el checklist CRÍTICO / ALTO / MEDIO / BAJO del agente.
3. Reporta cada hallazgo con archivo:línea, motivo y arreglo propuesto.
4. Termina con el veredicto. No apliques cambios salvo que el usuario lo pida.
