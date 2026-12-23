import { test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { NewUser } from '@data/customer';
import { STORAGE_KEYS, encodeStoredUser, toSession, toStoredCartItem } from '@data/storage';
import type { CartLine, StoredOrder, StoredUser } from '@data/storage';

export interface Seed {
  /** Replaces the cart. */
  cart(lines: readonly CartLine[]): Promise<void>;
  /** Registers the user in `lumaUsers` (no session). */
  user(user: NewUser): Promise<void>;
  /** Registers the user and signs them in (`lumaUser`). */
  session(user: NewUser): Promise<void>;
  /** Registers the user (if needed), adds the order to their history and sets `lumaLastOrder`. */
  order(user: NewUser, order: StoredOrder): Promise<void>;
}

interface Writes {
  readonly set: Readonly<Record<string, string>>;
  readonly users: readonly StoredUser[];
}

/**
 * Runs before the app loads, once per tab: the sessionStorage flag stops it
 * from overwriting what the app changes later (e.g. an emptied cart after checkout).
 * Users are upserted by email and their orders concatenated.
 *
 * The script is serialized into the page, so it cannot use anything from this module.
 * It validates and merges everything first, writes last, and sets the flag after the writes:
 * a failure before the writes leaves storage untouched, and a failure during them is reported
 * with the keys already written (never a silent half seed).
 */
async function applyOnLoad(page: Page, flag: string, writes: Writes): Promise<void> {
  await page.addInitScript(
    ({ flag: flagKey, writes: w, usersKey }) => {
      if (window !== window.top) return;
      if (sessionStorage.getItem(flagKey)) return;

      let users: unknown[] | undefined;
      if (w.users.length > 0) {
        let stored: unknown = [];
        const raw = localStorage.getItem(usersKey);
        if (raw !== null) {
          try {
            stored = JSON.parse(raw);
          } catch (error) {
            throw new Error(
              `seed: localStorage.${usersKey} no es JSON válido, no se escribió nada (${String(error)})`,
              { cause: error },
            );
          }
        }
        if (!Array.isArray(stored)) {
          throw new Error(`seed: localStorage.${usersKey} no es un array, no se escribió nada`);
        }
        const known: unknown[] = stored;
        const merged: unknown[] = [...known];
        for (const user of w.users) {
          const index = merged.findIndex(
            (u) => typeof u === 'object' && u !== null && (u as { email?: unknown }).email === user.email,
          );
          if (index < 0) {
            merged.push({ ...user, orders: [...user.orders] });
            continue;
          }
          const current = merged[index] as { orders?: unknown };
          const previous: unknown[] = Array.isArray(current.orders) ? current.orders : [];
          merged[index] = { ...current, orders: [...previous, ...user.orders] };
        }
        users = merged;
      }

      const written: string[] = [];
      try {
        for (const [key, value] of Object.entries(w.set)) {
          localStorage.setItem(key, value);
          written.push(key);
        }
        if (users !== undefined) {
          localStorage.setItem(usersKey, JSON.stringify(users));
          written.push(usersKey);
        }
        sessionStorage.setItem(flagKey, '1');
      } catch (error) {
        throw new Error(
          `seed: escritura incompleta, claves ya escritas [${written.join(', ')}] (${String(error)})`,
          { cause: error },
        );
      }
    },
    { flag, writes, usersKey: STORAGE_KEYS.users },
  );
}

function createSeed(page: Page): Seed {
  let calls = 0;
  const apply = (writes: Writes): Promise<void> => applyOnLoad(page, `__qaSeed${calls++}`, writes);
  return {
    cart: (lines) =>
      apply({ set: { [STORAGE_KEYS.cart]: JSON.stringify(lines.map(toStoredCartItem)) }, users: [] }),
    user: (user) => apply({ set: {}, users: [encodeStoredUser(user)] }),
    session: (user) =>
      apply({
        set: { [STORAGE_KEYS.session]: JSON.stringify(toSession(user)) },
        users: [encodeStoredUser(user)],
      }),
    order: (user, order) =>
      apply({
        set: { [STORAGE_KEYS.lastOrder]: JSON.stringify(order) },
        users: [encodeStoredUser(user, [order])],
      }),
  };
}

export const test = base.extend<{ seed: Seed }>({
  seed: async ({ page }, use) => {
    await use(createSeed(page));
  },
});
