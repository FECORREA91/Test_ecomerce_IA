import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import type { Activity } from '../screenplay/Activity';
import type { Actor } from '../screenplay/Actor';
import type { Target } from '../ui/Target';
import { handleDialogDuring } from '../utils/dialog';

type DialogAnswer = 'accept' | 'dismiss';

class ClickOn implements Activity {
  constructor(
    private readonly target: Target,
    private readonly dialog?: DialogAnswer,
  ) {}

  /**
   * The click raises a native `alert`/`confirm`: accept it and remember its text
   * (read it with `LastDialog.message()`). Fails if no dialog appears.
   */
  acceptingTheDialog(): Activity {
    return new ClickOn(this.target, 'accept');
  }

  /** Like `acceptingTheDialog`, but dismisses a `confirm` (Cancel). */
  dismissingTheDialog(): Activity {
    return new ClickOn(this.target, 'dismiss');
  }

  async performAs(actor: Actor): Promise<void> {
    const element = this.target.locateFor(actor);
    if (this.dialog === undefined) {
      await element.click();
      return;
    }
    const browser = BrowseTheWeb.as(actor);
    // A stale message from an earlier action must never answer LastDialog.message() for this one.
    browser.forgetDialog();
    const message = await handleDialogDuring(browser.page, () => element.click(), {
      accept: this.dialog === 'accept',
      description: `clicking ${this.target.toString()}`,
    });
    browser.rememberDialog(message);
  }

  toString(): string {
    const answer = { accept: ' and accepts the dialog', dismiss: ' and dismisses the dialog' };
    return `clicks on ${this.target.toString()}${this.dialog ? answer[this.dialog] : ''}`;
  }
}

export const Click = {
  on: (target: Target): ClickOn => new ClickOn(target),
};
