# Requisitos de testing (proyecto QA)

## Pirámide

1. **API** (`request` fixture): reglas de negocio, validaciones, preparación de datos. Rápidas y estables.
2. **E2E UI** (Playwright + Screenplay): journeys críticos del usuario.
3. **Visual / accesibilidad**: pantallas clave (`toHaveScreenshot`, auditoría WCAG).

Si un escenario se puede validar por API, no lo automatices por UI.

## Criterios de calidad de la suite

- Journeys críticos (`@smoke`) pasando al 100%.
- Tasa de flaky < 2%; todo test en cuarentena tiene issue.
- Smoke < 5 min, regresión completa < 30 min en CI.
- Cada test es independiente y se puede ejecutar solo.

## Flujo para un test nuevo

1. Escenario definido (ID del plan, criterio de aceptación).
2. Capa Screenplay completa (Targets + tareas + preguntas).
3. Spec con AAA, tags y `allureMeta`.
4. Ejecutar y **ver el test fallar** al menos una vez (romper la aserción a propósito) para confirmar que verifica algo.
5. `--repeat-each=5` en verde.
6. `npm run verify` y `/qa-review`.

## Fallos

1. Distinguir: defecto de producto vs defecto de test vs entorno (agente **allure-report-analyst**).
2. Intermitente → agente **flaky-test-hunter**.
3. Arreglar el test solo si el test está mal; si la app está mal, reportar el bug y marcar el test con `issue`.

## Estructura AAA

```typescript
test('adding a product updates the cart badge', async ({ shopper }) => {
  // Arrange
  await shopper.attemptsTo(Navigate.toProduct(products.sylviaCapri.sku));
  // Act
  await shopper.attemptsTo(AddToCart.with({ size: 'M' }));
  // Assert
  await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');
});
```

## Nombres

El título describe el comportamiento esperado, en presente:

```typescript
test('locked-out user sees an error', ...)
test('cart lists every added product', ...)
```
