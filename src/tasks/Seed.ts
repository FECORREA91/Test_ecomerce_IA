import { InspectDataLayer } from '../abilities/InspectDataLayer';
import { ManageBrowserStorage } from '../abilities/ManageBrowserStorage';
import type { NewUser } from '../data/customer';
import type { CartLine, StoredOrder } from '../data/storage';
import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';

/**
 * Prepares the app state in `localStorage` before the app loads (arrange without UI).
 * Call them BEFORE the first `Navigate`: the seed is applied on the next page load.
 */
export const Seed = {
  /** Replaces the cart. */
  cart: (lines: readonly CartLine[]): Activity =>
    Interaction.where(`has a cart with ${lines.length} line(s)`, (actor) =>
      ManageBrowserStorage.as(actor).seed.cart(lines),
    ),
  /** Registers the user in `lumaUsers` (no session). */
  user: (user: NewUser): Activity =>
    Interaction.where(`has a registered account ${user.email}`, (actor) =>
      ManageBrowserStorage.as(actor).seed.user(user),
    ),
  /** Registers the user and signs them in (`lumaUser`). */
  session: (user: NewUser): Activity =>
    Interaction.where(`is signed in as ${user.email}`, (actor) =>
      ManageBrowserStorage.as(actor).seed.session(user),
    ),
  /** Registers the user (if needed), adds the order to their history and sets `lumaLastOrder`. */
  order: (user: NewUser, order: StoredOrder): Activity =>
    Interaction.where(`has placed order ${order.orderId}`, (actor) =>
      ManageBrowserStorage.as(actor).seed.order(user, order),
    ),
};

export const RecordAnalytics = {
  /**
   * `adobeDataLayer` is lost on every navigation, and the app reloads right after login,
   * registration, logout and search. Call before navigating to keep every event across pages,
   * then ask `RecordedAnalyticsEvents.named(...)`.
   */
  acrossPages: (): Activity =>
    Interaction.where('records the analytics events across pages', (actor) =>
      InspectDataLayer.as(actor).dataLayer.recordAcrossPages(),
    ),
};
