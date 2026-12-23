import type { Page } from '@playwright/test';
import { Ability } from '../screenplay/Ability';
import type { Actor } from '../screenplay/Actor';
import { createDataLayer } from './support/dataLayer';
import type { DataLayer } from './support/dataLayer';

/** Reads the analytics events the app pushes to `window.adobeDataLayer`, also across navigations. */
export class InspectDataLayer extends Ability {
  readonly dataLayer: DataLayer;

  constructor(page: Page) {
    super();
    this.dataLayer = createDataLayer(page);
  }

  static using(page: Page): InspectDataLayer {
    return new InspectDataLayer(page);
  }

  static as(actor: Actor): InspectDataLayer {
    return actor.abilityTo(InspectDataLayer);
  }
}
