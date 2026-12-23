---
name: playwright-ci
description: Integración continua de la suite Playwright + Allure en GitHub Actions para este repo - matriz de navegadores, sharding, caché de navegadores, secretos, filtros por tag, merge de resultados, historial de Allure y publicación del reporte. Usar al modificar .github/workflows, al acelerar la suite en CI o al diagnosticar fallos que solo ocurren en CI.
---

# Playwright CI

## When to Use

- Se toca `.github/workflows/e2e.yml` o se crea un workflow nuevo.
- La suite supera los objetivos de tiempo (smoke < 5 min, regresión < 30 min).
- Un test falla solo en CI.

## How It Works

### Workflow actual (`.github/workflows/e2e.yml`)

- Matriz `project: [chromium, firefox, webkit]` con `fail-fast: false`.
- `typecheck` + `lint` solo en el job de chromium.
- Sube `allure-results-<project>` siempre y `test-results/` (traces) solo al fallar.
- Job `report`: descarga con `merge-multiple`, restaura `allure-history` desde caché y genera el reporte.

Respeta esta estructura al ampliar; no dupliques pasos entre jobs.

### Sharding

```yaml
strategy:
  fail-fast: false
  matrix:
    project: [chromium, firefox, webkit]
    shard: [1/3, 2/3, 3/3]
steps:
  - name: Run tests
    run: npx playwright test --project="$PROJECT" --shard="$SHARD"
    env:
      PROJECT: ${{ matrix.project }}
      SHARD: ${{ matrix.shard }}
  - uses: actions/upload-artifact@v4
    with:
      name: allure-results-${{ matrix.project }}-${{ strategy.job-index }} # único por shard
      path: allure-results/
```

Con `fullyParallel: true` los shards se reparten por test. Los nombres de artefacto deben ser únicos o `upload-artifact@v4` falla.

### Estrategia por evento

| Evento              | Qué corre                                 |
| ------------------- | ----------------------------------------- |
| `pull_request`      | `@smoke` en chromium (feedback rápido)    |
| `push` a main       | regresión completa, todos los navegadores |
| `schedule` nocturno | regresión + `@visual` + `@a11y`           |
| `workflow_dispatch` | input `grep` libre                        |

### Caché de navegadores

```yaml
- id: pw
  run: echo "version=$(npx playwright --version | cut -d' ' -f2)" >> "$GITHUB_OUTPUT"
- uses: actions/cache@v4
  id: pw-cache
  with:
    path: ~/.cache/ms-playwright
    key: pw-${{ runner.os }}-${{ steps.pw.outputs.version }}-${{ matrix.project }}
- if: steps.pw-cache.outputs.cache-hit != 'true'
  run: npx playwright install --with-deps "$PROJECT"
  env:
    PROJECT: ${{ matrix.project }}
- if: steps.pw-cache.outputs.cache-hit == 'true'
  run: npx playwright install-deps "$PROJECT"
  env:
    PROJECT: ${{ matrix.project }}
```

### Secretos y seguridad

- Credenciales en `secrets.*`; URLs y nombre de entorno en `vars.*`. Nunca en el YAML ni en un `echo`.
- `permissions: contents: read` por defecto; ampliar solo en el job que publica (`pages: write`, `id-token: write`).
- Pasa inputs a `run:` por `env:`, nunca interpolando `${{ }}` dentro del script (inyección de comandos).
- Fija las actions a una versión mayor (`@v4`) como mínimo; a SHA en repos sensibles.
- Los artefactos contienen capturas y traces: retención corta (7 días) y nunca de producción.

### Historial y publicación de Allure

- El historial (`allure-history`) se restaura antes de generar y se guarda después, con clave por rama.
- Publicar en GitHub Pages con `actions/upload-pages-artifact` + `actions/deploy-pages`, solo desde `main`.

### Fallos solo en CI

1. Descarga `test-results-<project>` y ábrelo con `npx playwright show-trace`.
2. Diferencias típicas: menos CPU (2 workers), Linux (fuentes, snapshots), sin caché, zona horaria UTC, datos compartidos entre shards.
3. Reproduce en local con `CI=1 npx playwright test <spec> --workers=2`.

## Examples

- `/qa-ci "añadir sharding 3x y smoke en PRs"` (agente `ci-pipeline-engineer`).
- Triage del reporte generado: `/qa-run` (agente `allure-report-analyst`).
