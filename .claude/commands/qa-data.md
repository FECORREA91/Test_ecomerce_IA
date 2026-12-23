---
description: Crea o corrige datos de prueba - factories, fixtures con preparación y limpieza por API y aislamiento en paralelo.
argument-hint: <dato o entidad necesaria, o spec con colisiones>
---

# /qa-data

Usa el agente `test-data-engineer` con la skill `test-data-management` para:

$ARGUMENTS

1. Revisa lo existente en `src/data/`, `src/fixtures/` y `src/config/env.ts`.
2. Clasifica cada dato (estático, credencial de entorno, dinámico) e impleméntalo donde corresponde.
3. Credenciales nuevas: `env.ts` + `.env.example` con valor de ejemplo; nunca valores reales.
4. Valida con `--repeat-each=5 --workers=4` sobre los specs afectados.
5. Ejecuta `npm run verify`.
6. Informa los cambios y los secretos de CI que hay que configurar.
