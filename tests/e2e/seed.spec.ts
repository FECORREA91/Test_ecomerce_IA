import { test, expect } from '@fixtures';
import { Navigate } from '@tasks';
import { HomeUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';

/**
 * Seed for the Playwright Test Agents (planner, generator, healer): they run
 * this test to prepare the page before exploring or recording. Luma keeps the
 * cart and users in localStorage, so every test starts anonymous with an empty cart.
 *
 * It also works as a smoke check that the store is reachable.
 */
test.describe('Seed', { tag: ['@seed'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Framework', feature: 'Seed', owner: 'qa-team' });
  });

  test('home page shows the hero heading', { tag: ['@smoke'] }, async ({ shopper }) => {
    await allureMeta({ story: 'Home page opens', severity: Severity.NORMAL });

    await shopper.attemptsTo(Navigate.toHome());

    await expect(shopper.sees(HomeUI.heroHeading)).toHaveText('New Luma Yoga Collection');
  });
});
