import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import type { Target } from '../ui/Target';

export const Press = {
  /** Presses a key on whatever element has the focus. */
  key: (key: string): Activity =>
    Interaction.where(`presses ${key}`, async (actor) => {
      await BrowseTheWeb.as(actor).page.keyboard.press(key);
    }),
  /** Presses a key inside a field (e.g. Enter to submit a search). */
  keyIn: (key: string, target: Target): Activity =>
    Interaction.where(`presses ${key} in ${target.toString()}`, async (actor) => {
      await target.locateFor(actor).press(key);
    }),
};

export const Focus = {
  on: (target: Target): Activity =>
    Interaction.where(`focuses ${target.toString()}`, async (actor) => {
      await target.locateFor(actor).focus();
    }),
};

export const Tab = {
  /**
   * Presses Tab until the focus lands inside `target`, at most `maxPresses` times. It does not fail
   * when the focus never gets there: ask `FocusedElement.isWithin(target)` and assert on the answer.
   */
  untilTheFocusReaches: (target: Target, maxPresses: number): Activity =>
    Interaction.where(
      `tabs until the focus reaches ${target.toString()} (max ${maxPresses})`,
      async (actor) => {
        const { page } = BrowseTheWeb.as(actor);
        const focused = target.locateFor(actor).and(page.locator(':focus'));
        for (let press = 0; press < maxPresses; press++) {
          await page.keyboard.press('Tab');
          if ((await focused.count()) > 0) return;
        }
      },
    ),
};
