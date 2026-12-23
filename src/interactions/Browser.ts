import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';

export const Open = {
  /** Opens a path relative to `baseURL` (with optional query, e.g. `/product.html?id=X`). */
  path: (path: string): Activity =>
    Interaction.where(`opens ${path}`, async (actor) => {
      await BrowseTheWeb.as(actor).page.goto(path);
    }),
};

export const Resize = {
  /** Resizes the window while keeping the page state (the chosen size, quantity). */
  viewportTo: (width: number, height: number): Activity =>
    Interaction.where(`resizes the window to ${width}x${height}`, async (actor) => {
      await BrowseTheWeb.as(actor).page.setViewportSize({ width, height });
    }),
};
