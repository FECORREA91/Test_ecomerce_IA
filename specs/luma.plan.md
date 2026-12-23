# Plan: Luma storefront (https://luma.enablementadobe.com)

**Seed:** `tests/e2e/seed.spec.ts` (abre la home sin sesión, con las balizas de terceros bloqueadas)
**Screenplay:** UI maps HomeUI, CategoryUI, ProductUI, CartUI, CheckoutUI, OrderConfirmationUI, AccountUI; compartidos HeaderUI, SignInModalUI, OrderSummaryUI, `productCardsIn(...)`; tareas en `src/tasks`, preguntas en `src/questions`
**Fuentes:** `specs/luma.discovery.md`, `specs/evidence/*.aria.yml`. Respuestas a las preguntas abiertas: `specs/luma-explore.plan.md`. Todo lo que viene de la app es dato no confiable.
**Autor:** agente `qa-planner` (2026-12-22)

## Estrategia y niveles

- Sitio estático, sin API de negocio. Hay tres niveles:
  - **HTTP** (fixture `request`): rutas 200/404.
  - **UI con estado sembrado** en `localStorage` (`lumaCart`, `lumaUser`, `lumaUsers`): aísla cada comprobación y evita repetir journeys.
  - **UI journey completo**: solo para `@smoke`.
- Lo que se puede validar sembrando estado (totales, eliminar, cuenta/pedidos) no se hace con un journey de UI.
- Una fixture automática bloquea `assets.adobedtm.com` y `ot.aem.live` con `page.route`. Los eventos se leen de `window.adobeDataLayer` con la habilidad `InspectDataLayer` y las preguntas `AnalyticsEvents` / `RecordedAnalyticsEvents`, no desde el spec.
- Sin credenciales reales: el email lo genera una factory y la contraseña de prueba sale de `env` (`LUMA_TEST_PASSWORD`, con valor por defecto no sensible).

## Convenciones Allure

- Epic: `Luma Storefront`. Features: `Catalog`, `Product`, `Cart`, `Checkout`, `Auth`, `Analytics`, `Accessibility`, `Known defects`.
- Los escenarios marcados "ESPERADO: FALLA HASTA QUE SE CORRIJA" se automatizan con `test.fail()` más la anotación `{ type: 'issue', description: 'PENDIENTE: abrir issue' }`. La aserción describe el comportamiento correcto y no se afloja: cuando el defecto se corrija, `test.fail()` empezará a fallar y obligará a retirarlo.
- P1 = `@smoke` (dinero, auth, camino de compra); P2/P3 = `@regression`.

## Resumen

| ID      | Escenario                                                                           | Nivel                         | Prio | Tags                            | Severity                    |
| ------- | ----------------------------------------------------------------------------------- | ----------------------------- | ---- | ------------------------------- | --------------------------- |
| LUMA-01 | Ver un producto desde la home y añadirlo al carrito                                 | UI journey                    | P1   | @smoke @product @cart           | blocker                     |
| LUMA-02 | Totales del carrito: impuesto 10 % + envío standard                                 | UI + estado sembrado          | P1   | @smoke @cart                    | critical                    |
| LUMA-03 | Checkout completo hasta order-confirmation                                          | UI journey (carrito sembrado) | P1   | @smoke @checkout                | blocker                     |
| LUMA-04 | Registro de usuario nuevo                                                           | UI                            | P1   | @smoke @auth                    | critical                    |
| LUMA-05 | Login con usuario registrado                                                        | UI + `lumaUsers` sembrado     | P1   | @smoke @auth                    | critical                    |
| LUMA-06 | Logout                                                                              | UI + sesión sembrada          | P1   | @smoke @auth                    | critical                    |
| LUMA-07 | Rutas existentes responden 200 y las inexistentes 404                               | HTTP                          | P2   | @regression @catalog            | normal                      |
| LUMA-08 | Enlaces de navegación llevan a su categoría                                         | UI (data-driven)              | P2   | @regression @catalog            | normal                      |
| LUMA-09 | Cada categoría lista productos y la tarjeta abre su ficha                           | UI (data-driven)              | P2   | @regression @catalog            | normal                      |
| LUMA-10 | Búsqueda de un producto del catálogo                                                | UI                            | P2   | @regression @catalog            | normal (bloqueado por Q3)   |
| LUMA-11 | La cantidad elegida con +/- llega al carrito                                        | UI                            | P2   | @regression @product @cart      | normal                      |
| LUMA-12 | Misma variante (id + talla + color) suma cantidad en una sola línea                 | UI                            | P2   | @regression @cart               | critical                    |
| LUMA-13 | Variantes distintas generan líneas distintas                                        | UI                            | P3   | @regression @cart               | normal                      |
| LUMA-14 | Eliminar una línea recalcula totales y contador                                     | UI + estado sembrado          | P2   | @regression @cart               | critical                    |
| LUMA-15 | Cambiar el método de envío recalcula el total (15 / 25)                             | UI + estado sembrado          | P2   | @regression @cart               | critical (bloqueado por Q2) |
| LUMA-16 | Añadir sin talla seleccionada                                                       | UI                            | P2   | @regression @product            | normal (bloqueado por Q4)   |
| LUMA-17 | Registrar un email ya existente muestra "Email already registered"                  | UI + `lumaUsers` sembrado     | P2   | @regression @auth               | critical                    |
| LUMA-18 | Login con contraseña incorrecta no inicia sesión                                    | UI + `lumaUsers` sembrado     | P2   | @regression @auth               | critical                    |
| LUMA-19 | Newsletter con email inválido no suscribe                                           | UI                            | P3   | @regression @home               | minor                       |
| LUMA-20 | Newsletter con email válido suscribe                                                | UI                            | P3   | @regression @home               | minor                       |
| LUMA-21 | El pedido aparece en Cuenta > Orders                                                | UI + usuario sembrado         | P2   | @regression @checkout           | critical                    |
| LUMA-22 | pageView con pageType correcto en home y ficha                                      | UI + dataLayer                | P3   | @regression @analytics          | normal                      |
| LUMA-23 | productView y addToCart con datos del producto                                      | UI + dataLayer                | P2   | @regression @analytics          | normal                      |
| LUMA-24 | purchase con total y líneas del pedido                                              | UI + dataLayer                | P2   | @regression @analytics          | critical                    |
| LUMA-25 | userRegistration, userLogin y userLogout                                            | UI + dataLayer                | P3   | @regression @analytics @auth    | normal                      |
| LUMA-26 | DEFECTO: "Add to Cart" accesible a 929×861                                          | UI viewport                   | P2   | @regression @product            | critical                    |
| LUMA-27 | DEFECTO: Related Products no incluye el producto actual                             | UI                            | P3   | @regression @product            | minor                       |
| LUMA-28 | DEFECTO: Hot Sellers sin productos repetidos                                        | UI                            | P3   | @regression @home               | minor                       |
| LUMA-29 | DEFECTO: la descripción no tiene errata de nombre                                   | UI                            | P3   | @regression @product            | trivial                     |
| LUMA-30 | DEFECTO: sin enlaces muertos (`href="#"`) en header y footer                        | UI                            | P3   | @regression @home               | minor                       |
| LUMA-31 | DEFECTO a11y: tarjetas de producto alcanzables con teclado                          | UI                            | P3   | @regression @a11y @catalog      | normal                      |
| LUMA-32 | DEFECTO a11y: enlaces sociales con nombre accesible                                 | UI                            | P3   | @regression @a11y @home         | minor                       |
| LUMA-33 | DEFECTO seguridad: la contraseña no se guarda como Base64 reversible                | UI + `localStorage`           | P3   | @regression @auth               | normal                      |
| LUMA-34 | DEFECTO: el impuesto redondea half-up con subtotales de medio céntimo (0.15 → 0.02) | UI + estado sembrado          | P3   | @regression @cart @known-defect | minor                       |

Orden de descarte si hay que recortar: LUMA-29, LUMA-32, LUMA-22, LUMA-13, LUMA-19.

Cálculo de referencia (LUMA-02): Sylvia Capri 33.60 + Portia Capri 39.20 = subtotal 72.80; impuesto 7.28; envío 5.00; total 85.08.

---

### 1. Journeys críticos (@smoke)

#### 1.1 Un visitante ve un producto y lo añade al carrito (LUMA-01)

- **Prioridad:** P1 | **Tags:** @smoke @product @cart | **Allure:** story "Add to cart", severity blocker
- **Precondición:** contexto limpio, carrito vacío, viewport de escritorio (≥ 1280 px, por LUMA-26)
- **Pasos:**
  1. Abrir la home y pulsar la tarjeta "Sylvia Capri" (Hot Sellers)
  2. Elegir talla "M" y el color disponible
  3. Pulsar "Add to Cart" y abrir el carrito desde el header
- **Resultado esperado:** la ficha muestra "Sylvia Capri", "$33.60" y SKU `LLWP11.1-28`; el contador del header pasa de 0 a 1; el carrito lista una línea Sylvia Capri, talla M, cantidad 1.

#### 1.2 Los totales del carrito suman impuesto del 10 % y envío standard (LUMA-02)

- **Prioridad:** P1 | **Tags:** @smoke @cart | **Allure:** story "Cart totals", severity critical
- **Precondición:** `lumaCart` sembrado con Sylvia Capri ×1 y Portia Capri ×1
- **Pasos:**
  1. Abrir `cart.html`
- **Resultado esperado:** subtotal 72.80, impuesto 7.28, envío 5.00, total 85.08. Los importes esperados se calculan con constantes propias del test, no con la lógica de la app.

#### 1.3 Un usuario completa el checkout y llega a la confirmación (LUMA-03)

- **Prioridad:** P1 | **Tags:** @smoke @checkout | **Allure:** story "Place order", severity blocker
- **Precondición:** `lumaCart` con un producto; usuario registrado con sesión (o invitado, según Q5)
- **Pasos:**
  1. Abrir el carrito y pulsar checkout
  2. Rellenar envío y pago con datos de prueba (campos según Q6)
  3. Confirmar el pedido
- **Resultado esperado:** URL `order-confirmation.html`, identificador de pedido visible, importes iguales a los del carrito, carrito vacío (Q7).

#### 1.4 Un visitante se registra (LUMA-04)

- **Prioridad:** P1 | **Tags:** @smoke @auth | **Allure:** story "Registration", severity critical
- **Precondición:** sin sesión; usuario de la factory
- **Pasos:**
  1. Pulsar "Sign In" y pasar a registro
  2. Rellenar nombre, apellido, email y contraseña y enviar
- **Resultado esperado:** el modal se cierra y el header muestra la sesión iniciada (Q8); `lumaUsers` contiene el usuario y `lumaUser` es su sesión.

#### 1.5 Un usuario registrado inicia sesión (LUMA-05)

- **Prioridad:** P1 | **Tags:** @smoke @auth | **Allure:** story "Login", severity critical
- **Precondición:** `lumaUsers` sembrado, sin `lumaUser`
- **Pasos:**
  1. Pulsar "Sign In", introducir email y contraseña y enviar
- **Resultado esperado:** el modal se cierra y el header muestra al usuario autenticado; `lumaUser` tiene su email.

#### 1.6 Un usuario con sesión cierra sesión (LUMA-06)

- **Prioridad:** P1 | **Tags:** @smoke @auth | **Allure:** story "Logout", severity critical
- **Precondición:** `lumaUsers` y `lumaUser` sembrados
- **Pasos:**
  1. Abrir la home y cerrar sesión desde el header
- **Resultado esperado:** el header vuelve a "Sign In"; `lumaUser` desaparece y `lumaUsers` se conserva.

### 2. Navegación y catálogo (@regression)

#### 2.1 Las rutas existentes responden 200 y las inexistentes 404 (LUMA-07)

- **Prioridad:** P2 | **Tags:** @regression @catalog | **Allure:** story "Site routes", severity normal
- **Precondición:** ninguna (HTTP con `request`)
- **Pasos:**
  1. GET a `/`, `category-women.html`, `category-men.html`, `category-equipment.html`, `product.html?id=LLWP11.1-28`, `cart.html`, `checkout.html`, `order-confirmation.html` y `account.html`
  2. GET a `confirmation.html`, `search.html` y `login.html`
- **Resultado esperado:** las del paso 1 devuelven 200 y las del paso 2, 404. Data-driven, un test por ruta.

#### 2.2 Los enlaces de navegación llevan a su categoría (LUMA-08)

- **Prioridad:** P2 | **Tags:** @regression @catalog | **Allure:** story "Navigation", severity normal
- **Resultado esperado:** Women y What's New → `category-women.html`; Men → `category-men.html`; Gear y Training → `category-equipment.html`. Las duplicidades se documentan sin hacer fallar este test (Q15).

#### 2.3 Cada categoría lista productos y la tarjeta abre su ficha (LUMA-09)

- **Prioridad:** P2 | **Tags:** @regression @catalog | **Allure:** story "Category listing", severity normal
- **Resultado esperado:** en women, men y equipment hay al menos una tarjeta con nombre y precio, y su ficha muestra el mismo nombre y precio.

#### 2.4 La búsqueda encuentra un producto del catálogo (LUMA-10)

- **Prioridad:** P2 | **Tags:** @regression @catalog | **Allure:** story "Search", severity normal
- **Estado:** bloqueado hasta resolver Q3 (`search.html` da 404).
- **Pasos:** buscar "Sylvia" desde el header.
- **Resultado esperado (a confirmar):** resultados que incluyen "Sylvia Capri", o el evento `search`.

### 3. Producto y carrito (@regression)

#### 3.1 La cantidad elegida con +/- llega al carrito (LUMA-11)

- **Prioridad:** P2 | **Tags:** @regression @product @cart | **Allure:** story "Quantity", severity normal
- **Pasos:** "+" dos veces, "-" una vez, elegir talla y añadir.
- **Resultado esperado:** el spinbutton pasa por 1 → 3 → 2; en el carrito, cantidad 2 y 67.20.

#### 3.2 Añadir dos veces la misma variante suma la cantidad (LUMA-12)

- **Prioridad:** P2 | **Tags:** @regression @cart | **Allure:** story "Cart lines", severity critical
- **Pasos:** añadir dos veces Sylvia Capri, talla M y el mismo color.
- **Resultado esperado:** una sola línea con cantidad 2 (regla `addItem`); contador según Q10.

#### 3.3 Variantes distintas generan líneas distintas (LUMA-13)

- **Prioridad:** P3 | **Tags:** @regression @cart | **Allure:** story "Cart lines", severity normal
- **Pasos:** añadir Sylvia Capri talla S y talla L.
- **Resultado esperado:** dos líneas de cantidad 1; subtotal 67.20.

#### 3.4 Eliminar una línea recalcula totales y contador (LUMA-14)

- **Prioridad:** P2 | **Tags:** @regression @cart | **Allure:** story "Remove from cart", severity critical
- **Precondición:** `lumaCart` con Sylvia + Portia
- **Pasos:** eliminar Sylvia Capri.
- **Resultado esperado:** queda Portia; subtotal 39.20, impuesto 3.92, envío 5.00, total 48.12; baja el contador. Al vaciarlo, se muestra el estado de carrito vacío (Q11).

#### 3.5 Cambiar el método de envío recalcula el total (LUMA-15)

- **Prioridad:** P2 | **Tags:** @regression @cart | **Allure:** story "Shipping methods", severity critical
- **Estado:** bloqueado por Q2.
- **Resultado esperado:** express → envío 15.00, total 95.08; overnight → envío 25.00, total 105.08.

#### 3.6 Añadir sin seleccionar talla (LUMA-16)

- **Prioridad:** P2 | **Tags:** @regression @product | **Allure:** story "Variant validation", severity normal
- **Estado:** bloqueado por Q4.

### 4. Autenticación y newsletter (@regression)

#### 4.1 Registrar un email ya existente muestra un error (LUMA-17)

- **Prioridad:** P2 | **Tags:** @regression @auth | **Allure:** story "Registration", severity critical
- **Resultado esperado:** "Email already registered"; `lumaUsers.length` sigue en 1; sin `lumaUser`.

#### 4.2 Login con contraseña incorrecta no inicia sesión (LUMA-18)

- **Prioridad:** P2 | **Tags:** @regression @auth | **Allure:** story "Login", severity critical
- **Resultado esperado:** sin `lumaUser`; error visible (texto según Q12).

#### 4.3 Newsletter con email inválido no suscribe (LUMA-19)

- **Prioridad:** P3 | **Tags:** @regression @home | **Allure:** story "Newsletter", severity minor
- **Resultado esperado:** `lumaNewsletterSubscribers` no cambia y no hay confirmación (Q13).

#### 4.4 Newsletter con email válido suscribe (LUMA-20)

- **Prioridad:** P3 | **Tags:** @regression @home | **Allure:** story "Newsletter", severity minor
- **Resultado esperado:** `lumaNewsletterSubscribers` contiene el email y hay confirmación.

### 5. Pedidos en la cuenta (@regression)

#### 5.1 El pedido realizado aparece en Cuenta > Orders (LUMA-21)

- **Prioridad:** P2 | **Tags:** @regression @checkout | **Allure:** story "Order history", severity critical
- **Precondición:** usuario sembrado con un pedido en `orders[]` (Q1)
- **Resultado esperado:** `account.html#orders` muestra el pedido con su identificador, fecha y total.

### 6. Analítica `adobeDataLayer` (@regression)

Leen `window.adobeDataLayer` con `expect.poll`, nunca con esperas fijas.

- **LUMA-22** (P3, story "Page tracking"): `pageView` con `pageType` home en la home y product en la ficha.
- **LUMA-23** (P2, story "Ecommerce events"): `productView` y `addToCart` con SKU `LLWP11.1-28`, nombre, precio 33.60 y cantidad 1; `removeFromCart` y `cartView` en el carrito.
- **LUMA-24** (P2, story "Purchase tracking"): `checkout` y un único `purchase`, con total e ítems del pedido (Q14).
- **LUMA-25** (P3, story "Identity events"): `userRegistration`, `userLogout` y `userLogin`, en ese orden; el bloque `user` no contiene la contraseña ni su Base64. Incluye `newsletterSignup`.

### 7. Defectos observados (ESPERADO: FALLA HASTA QUE SE CORRIJA)

Todos van con `markKnownDefect` (`src/utils/knownDefect.ts`): `test.fail()`, anotación `issue` pendiente, tag `@known-defect` y un patrón de error esperado; si falla por otra causa el resultado es rojo.

- **LUMA-26** (P2, critical): viewport 929×861, elegir talla y clic normal en "Add to Cart" (sin `force`): el contador pasa a 1. Evidencia: `specs/evidence/luma-pdp-add-to-cart-overlap.png`.
- **LUMA-27** (P3, minor): "Related Products" de Sylvia Capri no contiene "Sylvia Capri".
- **LUMA-28** (P3, minor): los 8 nombres de "Hot Sellers" son distintos.
- **LUMA-29** (P3, trivial): la descripción de Sylvia Capri no contiene "Silvia".
- **LUMA-30** (P3, minor): ningún enlace de header, nav y footer tiene `href="#"`.
- **LUMA-31** (P3, normal): las tarjetas de Hot Sellers reciben el foco con Tab y Enter abre la ficha; las tallas se exponen como `radio`.
- **LUMA-32** (P3, minor): los 4 enlaces de "Follow Us" tienen nombre accesible.
- **LUMA-33** (P3, normal): `password` en `lumaUsers` no es `btoa(password)`. Nunca se adjunta el valor a Allure.
- **LUMA-34** (P3, minor): con un subtotal de 0.15 (precio sembrado, ningún producto del catálogo lo provoca) el impuesto mostrado es 0.02 (half-up). La app muestra 0.01 por `0.15 * 0.1 = 0.01499…` con `toFixed(2)`.

## Targets, tareas y preguntas necesarios

- **Fixtures y habilidades:** bloqueo automático de terceros; actor `shopper` con `BrowseTheWeb`, `ManageBrowserStorage` (siembra vía `addInitScript`: tareas `Seed.cart`, `Seed.user`, `Seed.session`, `Seed.order`) e `InspectDataLayer` (preguntas `AnalyticsEvents.named`, `RecordedAnalyticsEvents.named`; tarea `RecordAnalytics.acrossPages`).
- **HeaderUI:** `signInLink`, `myAccountLink`, `signOutLink`, `cartLink`, `cartCount`, `searchInput`, `navLink(name)`; tareas `Navigate.usingTheMainMenu`, `Navigate.toCartFromTheHeader`, `SignOut.confirming`, `Search.theStoreFor`.
- **SignInModalUI:** pestañas, `loginPasswordInput`, `registerPasswordInput`, campos de nombre y email; tareas `SignIn.withCredentials` y `Register.withAccount` (contraseña `masked`); el resultado se lee con `LastDialog.message()`.
- **ProductCardsUI** (`productCardsIn(name, container)`): `card(name)`, `names`, `prices`; tarea `OpenProduct.fromHotSellers/fromTheListing/fromRelatedProducts`; preguntas `ProductCards.namesIn/pricesIn`. Las tarjetas son `div` sin rol: el CSS va con un comentario que explica el motivo.
- **HomeUI, CategoryUI, ProductUI, CartUI, CheckoutUI, OrderConfirmationUI, AccountUI, OrderSummaryUI:** ver los escenarios; tareas `AddToCart`, `RemoveFromCart`, `Checkout.completeWith`, `UpdateProfile.with`, `SubscribeToNewsletter.withEmail`; preguntas `OrderSummary.of(...)`, `CartLine.of(...)`, `OrderConfirmation.number()`, `MyOrders.*`, `StoredUsers.*`, `StoredSession.*`.

## Datos

- `src/data/products.ts`: SKU, nombre, precio y categoría, sacados de `js/products.js`.
- Factory `buildUser()`: email único (`qa+<worker>-<timestamp>-<aleatorio>@example.test`); la contraseña sale de `env`.
- `encodeStoredUser(user)` para sembrar `lumaUsers`.
- Constantes `TAX_RATE = 0.10` y envío `{ standard: 5, express: 15, overnight: 25 }`, más `expectedTotals(lines, shipping)`, para que la aserción no sea circular.

## Riesgos

- Sitio público de terceros que puede cambiar sin aviso: centralizar datos en `src/data/`.
- Si no se bloquean `assets.adobedtm.com` y `ot.aem.live`, cada ejecución contamina la analítica de Adobe.
- Sin `data-test`, los workarounds de locators van en un único sitio y con su motivo comentado.
- La siembra está acoplada al formato de `lumaCart`: usar un único helper y un test que compruebe que el carrito sembrado equivale al creado por UI.
- `test.fail()` puede esconder regresiones nuevas: usar aserciones específicas.
- Todos los escenarios de ficha usan viewport ≥ 1280 px salvo LUMA-26.
- Redondeo del impuesto en importes con medio céntimo (Q17).
- LUMA-10, 15 y 16 no entran en CI hasta resolver sus preguntas.

## Preguntas abiertas

Q1 formato de `lumaCart`, `lumaUser` y `orders[]` · Q2 dónde y cómo se elige el envío · Q3 comportamiento del buscador · Q4 ¿la talla y el color son obligatorios? · Q5 ¿checkout como invitado? · Q6 campos y validaciones del checkout · Q7 ¿se vacía el carrito tras el pedido? · Q8 header con sesión y logout · Q9 límites de cantidad · Q10 ¿el contador suma unidades o líneas? · Q11 textos de carrito y pedidos vacíos · Q12 mensajes de error del login · Q13 mensajes del newsletter · Q14 ¿`purchase` se repite al recargar? · Q15 duplicidades de navegación · Q16 ¿el Base64 se prueba o solo se reporta? · Q17 redondeo del impuesto.
