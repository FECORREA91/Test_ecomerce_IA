# Planes de prueba (specs/)

Planes en Markdown que producen `/qa-plan` (agente `qa-planner`, a partir del código y la historia) o `/qa-explore` (agente `playwright-test-planner`, explorando la app en vivo). Son la fuente de los escenarios que automatiza `/qa-test`.

- `specs/<feature>.plan.md`: plan versionado.
- `specs/drafts/`: borradores grabados por `playwright-test-generator`. No se versionan ni se ejecutan; `qa-test-writer` los convierte en specs Screenplay.

## Formato

```markdown
# Plan: <Feature>

**Seed:** `tests/e2e/seed.spec.ts`
**Screenplay:** CartUI, `AddToCart.with`, `CartLine.of` (faltan: WishlistUI, `AddToWishlist.theProduct`)

### 1. <Grupo de escenarios>

#### 1.1 <Comportamiento esperado, en presente>

- **Prioridad:** P1 | **Tags:** @smoke @cart | **Allure:** story "Add to cart", severity critical
- **Precondición:** usuario autenticado, carrito vacío
- **Pasos:**
  1. Añadir "Sauce Labs Backpack" al carrito
- **Resultado esperado:** el badge del carrito muestra "1"
```

Reglas: escenarios independientes (sin orden ni estado compartido), un comportamiento por escenario, y "API" en lugar de UI cuando se pueda validar sin navegador.
