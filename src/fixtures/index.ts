import { mergeTests } from '@playwright/test';
import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import { InspectDataLayer } from '../abilities/InspectDataLayer';
import { ManageBrowserStorage } from '../abilities/ManageBrowserStorage';
import { Actor } from '../screenplay/Actor';
import { test as knownDefectTest } from '../utils/knownDefect';
import { test as thirdPartyTest } from './thirdParty';
import { test as userTest } from './user';

/**
 * Only wiring lives here: the actor of each test and its abilities. Tasks, interactions and
 * questions are imported in the spec from `@tasks`, `@interactions` and `@questions`.
 *
 * `api.ts` stays apart on purpose: API specs import `@fixtures/api` so they do not start a
 * browser context (the third-party blocker is an auto fixture that needs one).
 *
 * To give the actor a new ability: create it in `src/abilities/` and add it to `whoCan` below.
 */
interface ActorFixtures {
  /**
   * The person using the store in this test. Starts anonymous with an empty cart (Luma keeps the
   * state in `localStorage`); arrange it with the `Seed` tasks.
   */
  shopper: Actor;
}

const baseTest = mergeTests(thirdPartyTest, userTest, knownDefectTest);

export const test = baseTest.extend<ActorFixtures>({
  shopper: async ({ page }, use) => {
    await use(
      new Actor('Shopper').whoCan(
        BrowseTheWeb.using(page),
        ManageBrowserStorage.using(page),
        InspectDataLayer.using(page),
      ),
    );
  },
});

export { expect } from '@playwright/test';
