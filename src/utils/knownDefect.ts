import { test as base } from '@playwright/test';
import type { TestInfo } from '@playwright/test';

/** A product defect the test describes in its CORRECT form, so it is expected to fail until it is fixed. */
export interface KnownDefect {
  /** Plan id, e.g. "LUMA-26". */
  readonly id: string;
  /** What is wrong in the app; shown in the `issue` annotation. */
  readonly summary: string;
  /**
   * The failure the defect produces. If the test fails with anything else (timeout on a
   * precondition, broken locator, fixture error) the result is turned into a real failure.
   */
  readonly errorPattern: RegExp;
}

// Playwright runs each test in a single worker process, so a module-level map is enough.
const registered = new Map<string, KnownDefect>();

// eslint-disable-next-line no-control-regex -- ANSI colour codes are in Playwright's error messages.
const ANSI = /\u001b\[[0-9;]*m/g;

/**
 * Marks the running test as a known defect: `test.fail()` + an `issue` annotation "PENDIENTE: ..." +
 * the expected error pattern, which the auto fixture `knownDefectGuard` checks after the test.
 *
 * Call it first in the test and put web-first PRECONDITIONS (the page is where the defect
 * shows up) before the assertion that is expected to fail. Without them, any broken
 * locator would also count as "expected failure".
 */
export function markKnownDefect(testInfo: TestInfo, defect: KnownDefect): void {
  testInfo.fail();
  testInfo.annotations.push({ type: 'issue', description: `PENDIENTE: ${defect.id} ${defect.summary}` });
  registered.set(testInfo.testId, defect);
}

/**
 * Auto fixture (exported to `@fixtures` through `mergeTests`). When a test marked with
 * `markKnownDefect` fails for a reason other than its `errorPattern`, it sets `expectedStatus`
 * to 'passed' so Playwright counts that failure as unexpected (red) rather than "expected to fail".
 */
export const test = base.extend<{ knownDefectGuard: void }>({
  knownDefectGuard: [
    async ({}, use, testInfo) => {
      await use();
      const defect = registered.get(testInfo.testId);
      registered.delete(testInfo.testId);
      if (!defect || testInfo.errors.length === 0) return;
      const messages = testInfo.errors.map((error) => (error.message ?? '').replace(ANSI, ''));
      if (messages.every((message) => defect.errorPattern.test(message))) return;
      const other = messages.find((message) => !defect.errorPattern.test(message)) ?? '';
      const firstLine = other.split('\n').find((line) => line.trim() !== '') ?? other;
      testInfo.expectedStatus = 'passed';
      testInfo.errors.push({ message: `${defect.id} falló por otra causa: ${firstLine}` });
    },
    { auto: true },
  ],
});
