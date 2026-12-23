import { test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { NewUser } from '@data/customer';
import { readSurvivingNavigation } from '@utils/navigation';
import {
  STORAGE_KEYS,
  encodeLikeBtoa,
  isCartLine,
  isStoredSession,
  isStoredUser,
  parseStoredList,
  parseStoredValue,
} from '@data/storage';
import type { StoredCartItem, StoredSession, StoredUser } from '@data/storage';

/** Reads what the app keeps in `localStorage`. A read interrupted by a page reload is repeated on the new document. */
export interface Storage {
  users(): Promise<StoredUser[]>;
  cart(): Promise<StoredCartItem[]>;
  /** The signed-in user (`lumaUser`), or `null` without a session. */
  session(): Promise<StoredSession | null>;
  newsletterSubscribers(): Promise<string[]>;
  /**
   * True when the stored password of `user` is `btoa(password)`. Returns a boolean so the secret never
   * reaches a failure message. Throws when the user is not in `lumaUsers`, so a missing registration
   * is never mistaken for "the password is not Base64".
   */
  storesPasswordAsBase64(user: NewUser): Promise<boolean>;
}

const isString = (value: unknown): value is string => typeof value === 'string';

function createStorage(page: Page): Storage {
  const raw = (key: string): Promise<string | null> =>
    readSurvivingNavigation(page, () => page.evaluate((k) => localStorage.getItem(k), key));
  const list = async <T>(key: string, guard: (item: unknown) => item is T): Promise<T[]> =>
    parseStoredList(`localStorage.${key}`, await raw(key), guard);
  const users = (): Promise<StoredUser[]> => list(STORAGE_KEYS.users, isStoredUser);
  return {
    users,
    cart: () => list(STORAGE_KEYS.cart, isCartLine),
    session: async () =>
      parseStoredValue(
        `localStorage.${STORAGE_KEYS.session}`,
        await raw(STORAGE_KEYS.session),
        isStoredSession,
      ),
    newsletterSubscribers: () => list(STORAGE_KEYS.newsletter, isString),
    storesPasswordAsBase64: async (user) => {
      const stored = (await users()).find((u) => u.email === user.email);
      if (stored === undefined) {
        throw new Error(
          `storesPasswordAsBase64: el usuario ${user.email} no está en localStorage.${STORAGE_KEYS.users}`,
        );
      }
      return stored.password === encodeLikeBtoa(user.password);
    },
  };
}

export const test = base.extend<{ storage: Storage }>({
  storage: async ({ page }, use) => {
    await use(createStorage(page));
  },
});
