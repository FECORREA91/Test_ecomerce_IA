---
name: test-data-management
description: Gestión de datos de prueba en este repo - datos estáticos tipados en src/data, factories con valores únicos y faker, preparación y limpieza por API mediante fixtures, aislamiento en paralelo y usuarios por worker. Usar al crear datos para un test, al detectar colisiones entre tests paralelos o al añadir una factory.
---

# Test Data Management

## When to Use

- Un test necesita datos (usuarios, productos, pedidos) que no existen o que otro test puede modificar.
- Tests que fallan solo en paralelo o solo en la segunda ejecución.
- Se añade un tipo de dato nuevo al framework.

## How It Works

### Tres tipos de datos

| Tipo                   | Dónde                          | Ejemplo                                |
| ---------------------- | ------------------------------ | -------------------------------------- |
| Estático de referencia | `src/data/*.ts` con `as const` | `products.backpack`, mensajes de error |
| Credenciales / entorno | `src/config/env.ts`            | usuarios, contraseñas, tokens          |
| Dinámico por test      | `src/data/factories/*.ts`      | cliente nuevo, pedido nuevo            |

Nunca credenciales ni datos personales reales en ninguno de los tres.

### Factory

Requiere `npm i -D @faker-js/faker`.

```typescript
// src/data/factories/customer.ts
import { faker } from '@faker-js/faker';

export interface Customer {
  readonly firstName: string;
  readonly lastName: string;
  readonly postalCode: string;
  readonly email: string;
}

export function buildCustomer(overrides: Partial<Customer> = {}): Customer {
  const unique = `${Date.now()}-${faker.string.alphanumeric(6)}`;
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    postalCode: faker.location.zipCode('#####'),
    email: `qa+${unique}@example.test`, // dominio reservado: nunca envía correo real
    ...overrides,
  };
}
```

- Devuelve objetos nuevos; los `overrides` expresan solo lo que le importa al test.
- Reproducibilidad al depurar: `faker.seed(Number(process.env.FAKER_SEED))` y adjunta la semilla a Allure.

### Preparación y limpieza en fixtures

```typescript
export const test = base.extend<{ order: Order }>({
  order: async ({ ordersClient }, use) => {
    const order = await ordersClient.createOrThrow(buildOrder());
    await use(order);
    await ordersClient.remove(order.id); // corre aunque el test falle
  },
});
```

- Preparar por API (skill `playwright-api-testing`), no por UI.
- La limpieza acepta 404 (ya borrado), pero no oculta otros errores: regístralos.

### Aislamiento en paralelo

- Datos únicos por test: `test.info().testId` o `Date.now()` en nombres y correos.
- Estado de cuenta compartido (carrito, preferencias): un usuario por worker con `test.info().parallelIndex` sobre un pool en `env` (`QA_USER_0..N`) y un `storageState` por worker.
- Nunca depender de datos creados por otro test ni del orden de ejecución.

### Entornos

- Flujos que modifican datos: `test.skip(env.envName === 'prod', 'Mutating flow')`.
- Los datos semilla del entorno de QA se documentan en el plan de pruebas, no se asumen.

## Examples

- Detectar colisiones: `npx playwright test <spec> --project=chromium --repeat-each=5 --workers=4`.
- Estabilidad general: skill `playwright-stability`.
