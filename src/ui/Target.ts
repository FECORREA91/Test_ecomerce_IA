import type { Locator, Page } from '@playwright/test';
import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import type { Actor, Locatable } from '../screenplay/Actor';

/**
 * A named element of the UI. The description is what the reports show ("the Add to Cart button")
 * and `locate` is the Playwright locator, resolved on the page of the actor that uses it.
 *
 * Targets only locate: no actions, no reads, no assertions. Group them per screen in `src/ui/*UI.ts`;
 * parameterised targets are functions that return a Target (`CartUI.line(name)`).
 */
export class Target implements Locatable {
  private constructor(
    private readonly description: string,
    readonly locate: (page: Page) => Locator,
  ) {}

  static the(description: string): { locatedBy(locate: (page: Page) => Locator): Target } {
    return { locatedBy: (locate) => new Target(description, locate) };
  }

  locateFor(actor: Actor): Locator {
    return this.locate(BrowseTheWeb.as(actor).page);
  }

  toString(): string {
    return this.description;
  }
}
