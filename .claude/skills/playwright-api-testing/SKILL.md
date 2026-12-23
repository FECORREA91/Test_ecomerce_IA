---
name: playwright-api-testing
description: Tests de API con Playwright + TypeScript en este repo - fixture request, clientes API tipados en src/api, validación de contratos, preparación y limpieza de datos por API y metadatos de Allure. Usar al automatizar reglas de negocio o validaciones que no necesitan UI, al crear un cliente API o al preparar datos para specs E2E.
---

# Playwright API Testing

## When to Use

- El escenario se puede validar sin navegador (reglas de negocio, validaciones, permisos, códigos de estado).
- Un spec E2E necesita datos previos: crearlos por API es más rápido y estable que por UI.
- Se crea o amplía un cliente de un servicio.

Regla de la pirámide: si se puede validar por API, no se automatiza por UI.

## How It Works

### Estructura

```text
src/api/
  clients/OrdersClient.ts   un cliente por recurso
  types/order.ts            tipos del contrato
tests/api/<feature>/*.api.spec.ts
```

Flujo de dependencias: `spec -> fixtures -> api clients -> utils`. Los clientes no contienen `expect`, igual que las tareas y preguntas de Screenplay. Son el único sitio donde se usa el decorador `@step`. Si un spec E2E necesita un cliente, se le da al actor como habilidad (`src/abilities/`). Al crear `src/api/`, añade el alias `"@api/*": ["src/api/*"]` en `tsconfig.json`.

### Cliente tipado

```typescript
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { step } from '@utils/step';

export interface Order {
  readonly id: string;
  readonly status: 'NEW' | 'PAID';
  readonly total: number;
}
export interface NewOrder {
  readonly items: readonly { sku: string; qty: number }[];
}

export class OrdersClient {
  constructor(private readonly request: APIRequestContext) {}

  @step('Create order via API')
  async create(order: NewOrder): Promise<APIResponse> {
    return this.request.post('/api/orders', { data: order });
  }

  @step('Create order via API (setup)')
  async createOrThrow(order: NewOrder): Promise<Order> {
    const response = await this.create(order);
    if (!response.ok()) {
      throw new Error(`Order setup failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()) as Order;
  }

  @step('Delete order via API')
  async remove(id: string): Promise<APIResponse> {
    return this.request.delete(`/api/orders/${encodeURIComponent(id)}`);
  }
}
```

- Los métodos de prueba devuelven `APIResponse`: el spec decide qué asertar (status, cuerpo, headers).
- Los métodos de preparación (`*OrThrow`) fallan con un mensaje claro que incluye status y cuerpo, sin tokens.

### Fixture

```typescript
export const test = base.extend<{ ordersClient: OrdersClient }>({
  ordersClient: async ({ request }, use) => {
    await use(new OrdersClient(request));
  },
});
```

Autenticación: `extraHTTPHeaders` en un proyecto `api` de `playwright.config.ts` (sin `dependencies` de navegador) o `request.newContext({ storageState })`. Tokens siempre desde `env`.

### Spec

```typescript
import { test, expect } from '@fixtures/api';
import { allureMeta, Severity } from '@utils/allure';

test.describe('Orders API', { tag: ['@orders', '@api'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Shopping', feature: 'Orders API' });
  });

  test('rejects an order without items', { tag: ['@regression'] }, async ({ ordersClient }) => {
    await allureMeta({ story: 'Validation', severity: Severity.CRITICAL });

    const response = await ordersClient.create({ items: [] });

    expect(response.status()).toBe(422);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining('items') });
  });
});
```

### Contratos

- Valida la forma de la respuesta, no solo el status: `toMatchObject` para campos clave o un esquema (`zod`) si el contrato es grande.
- Casos mínimos por endpoint: éxito, validación (4xx), sin autenticación (401), sin permisos (403), recurso inexistente (404).

### Allure

- Adjunta petición y respuesta solo al fallar, **sin** `Authorization`, cookies ni datos personales.
- `severity` según el impacto de la regla de negocio, igual que en E2E.

## Examples

- `/qa-api "Orders: crear, validar items vacíos, 401 sin token"` (agente `api-test-writer`).
- Datos para E2E con limpieza: skill `test-data-management`.
