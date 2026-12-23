---
description: Reproduce, diagnostica y corrige un test intermitente buscando su causa raíz.
argument-hint: <ruta del spec> [título del test]
---

# /qa-flaky

Usa el agente `flaky-test-hunter` con la skill `playwright-stability` sobre:

$ARGUMENTS

1. Reproduce con `--repeat-each=20 --retries=0` y registra la tasa de fallo.
2. Analiza el trace y el mensaje de error del fallo.
3. Clasifica la causa raíz y corrígela en la capa adecuada (Target, tarea/interacción, fixture o datos), nunca subiendo timeouts ni retries.
4. Vuelve a ejecutar 20 veces y exige 20/20.
5. Si no hay arreglo seguro, pon el test en cuarentena con `test.fixme` + ID de issue y explícalo.
