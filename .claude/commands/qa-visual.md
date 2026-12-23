---
description: Añade pruebas de regresión visual y de accesibilidad (axe, WCAG 2.2 AA) a una o varias pantallas.
argument-hint: <pantalla(s) o feature> [visual|a11y]
---

# /qa-visual

Usa el agente `visual-a11y-tester` con la skill `visual-a11y-testing` sobre:

$ARGUMENTS

1. Identifica estados a cubrir y el locator que indica "listo" en cada uno; añade el Target al UI map si falta algo.
2. Visual en `tests/visual/<feature>/` (tag `@visual`) con máscaras y animaciones desactivadas.
3. A11y en `tests/a11y/<feature>/` (tag `@a11y`) con `AccessibilityViolations.seriousAndCritical(name)` y las violaciones adjuntas a Allure.
4. Ejecuta en chromium y luego `--repeat-each=3`; no generes baselines fuera de Linux/CI.
5. Ejecuta `npm run verify`.
6. Informa las violaciones por regla e impacto y las baselines pendientes de generar en CI.
