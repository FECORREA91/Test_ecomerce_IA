import type { Page } from '@playwright/test';

/** Errors Playwright raises when a navigation replaces the page while a call is running. */
const NAVIGATION_ERROR =
  /Execution context was destroyed|because of a navigation|Cannot find context with specified id|Frame was detached/i;

const MAX_ATTEMPTS = 5;

/**
 * Runs a page read (`page.evaluate`) and repeats it when a navigation destroyed the execution
 * context mid-call. The app reloads or redirects after login, registration, logout and search,
 * so a read can land exactly on that reload. Only that error is retried: any other one, and the
 * last navigation error after MAX_ATTEMPTS, is thrown as is. Between attempts it waits for the new
 * document (`domcontentloaded`), never for a fixed time.
 */
export async function readSurvivingNavigation<T>(page: Page, read: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt >= MAX_ATTEMPTS || !NAVIGATION_ERROR.test(message)) throw error;
      await page.waitForLoadState('domcontentloaded');
    }
  }
}
