---
description: Crea un Page Object (o Component Object) nuevo siguiendo el POM del repo y registra su fixture.
argument-hint: <NombrePage> <ruta o URL> [descripción de la pantalla]
---

# /qa-page

Usa el agente `pom-architect` con la skill `playwright-pom` para crear:

$ARGUMENTS

1. Revisa `src/pages/` y `src/components/` para reutilizar componentes existentes.
2. Si la ruta es accesible, identifica roles, labels y atributos `data-test` de la pantalla.
3. Crea `src/pages/<Nombre>.ts` extendiendo `BasePage` (o `src/components/<Nombre>Component.ts` si es una zona compartida).
4. Registra la fixture en `src/fixtures/index.ts`.
5. Ejecuta `npm run typecheck && npm run lint` y corrige errores.
6. Muestra el page object final y los locators que quedaron con CSS, con su justificación.
