import type { Page } from '@playwright/test';
import { Ability } from '../screenplay/Ability';
import type { Actor } from '../screenplay/Actor';
import { createSeed } from './support/seed';
import type { Seed } from './support/seed';
import { createStorage } from './support/storage';
import type { Storage } from './support/storage';

/**
 * Luma is a static site: users, cart, session and orders live in `localStorage`.
 * This ability writes that state before the app loads (`seed`) and reads what the app stored (`read`).
 * Used by the `Seed` tasks and the storage questions.
 */
export class ManageBrowserStorage extends Ability {
  readonly seed: Seed;
  readonly read: Storage;

  constructor(page: Page) {
    super();
    this.seed = createSeed(page);
    this.read = createStorage(page);
  }

  static using(page: Page): ManageBrowserStorage {
    return new ManageBrowserStorage(page);
  }

  static as(actor: Actor): ManageBrowserStorage {
    return actor.abilityTo(ManageBrowserStorage);
  }
}
