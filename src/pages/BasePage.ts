import type { Page } from '@playwright/test';

/**
 * Base class for every page object.
 *
 * Rules (enforced by ESLint and the `.claude/hooks/playwright-guard.js` hook):
 * - Page objects expose locators and business actions; they never assert.
 * - Locators are defined once, as readonly fields, using user-facing
 *   locators first (getByRole / getByLabel / getByText).
 * - Actions return `Promise<void>`, simple data, or the next page object for navigation.
 */
export abstract class BasePage {
  /** Path relative to `baseURL`, used by `goto()`. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /**
   * Opens the page. Pass a path (with optional query, e.g. `/product.html?id=X`)
   * to open a variant of the page; without arguments it opens `path`.
   */
  async goto(path: string = this.path): Promise<this> {
    await this.page.goto(path);
    return this;
  }

  get url(): string {
    return this.page.url();
  }
}
