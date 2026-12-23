import { test as base } from '@playwright/test';
import type { NewUser } from '@data/customer';
import { buildUser } from '@data/factories/user.factory';

export const test = base.extend<{ user: NewUser }>({
  /** A new, unique user per test (not registered in the app); the worker index is part of the email. */
  user: async ({}, use, testInfo) => {
    await use(buildUser({}, testInfo.parallelIndex));
  },
});
