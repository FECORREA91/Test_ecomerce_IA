---
description: Ejecuta la suite (o un subconjunto por tag, carpeta o navegador), genera el reporte Allure y entrega un informe de triage.
argument-hint: '[@tag | ruta | --project=<navegador>]'
---

# /qa-run

1. Limpia resultados previos: `npm run clean`.
2. Ejecuta la suite con los filtros recibidos. Si `$ARGUMENTS` empieza por `@`, pásalo como `--grep`; si es una ruta, pásalo como archivo; si está vacío, usa `--project=chromium`:

   ```bash
   npx playwright test $ARGUMENTS
   ```

3. Genera el reporte: `npm run allure:generate`.
4. Usa el agente `allure-report-analyst` sobre `allure-results/` para producir el informe (totales, fallos agrupados por causa, flaky, cobertura por feature).
5. Muestra el informe e indica `npm run allure:open` para ver el reporte visual. No modifiques código en este comando.
