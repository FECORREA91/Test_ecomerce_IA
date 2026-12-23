import type { Page } from '@playwright/test';
import { Ability } from '../screenplay/Ability';
import type { Actor } from '../screenplay/Actor';

/**
 * Lets an actor drive the browser through a Playwright `Page`. It also keeps the text of the
 * last native dialog: Luma reports most outcomes (login, add to cart, profile saved) with
 * `alert()`/`confirm()`, so the interaction that answers the dialog records it here and the
 * `LastDialog.message()` question reads it.
 */
export class BrowseTheWeb extends Ability {
  private lastDialog: string | undefined;

  constructor(readonly page: Page) {
    super();
  }

  static using(page: Page): BrowseTheWeb {
    return new BrowseTheWeb(page);
  }

  static as(actor: Actor): BrowseTheWeb {
    return actor.abilityTo(BrowseTheWeb);
  }

  rememberDialog(message: string): void {
    this.lastDialog = message;
  }

  forgetDialog(): void {
    this.lastDialog = undefined;
  }

  /** Text of the last dialog answered. Throws if no dialog has been answered yet. */
  lastDialogMessage(): string {
    if (this.lastDialog === undefined) {
      throw new Error('No dialog has been answered yet: use Click.on(target).acceptingTheDialog()');
    }
    return this.lastDialog;
  }
}
