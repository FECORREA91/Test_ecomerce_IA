import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { attachJson } from './allure';

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

export type AxeImpact = 'minor' | 'moderate' | 'serious' | 'critical';

/** Exact number of offending nodes per axe rule id. */
export type ViolationBaseline = Readonly<Record<string, number>>;

export interface ScanOptions {
  /**
   * CSS selectors to leave out of the scan. Every entry needs a written reason
   * and an issue, so a violation is never hidden silently.
   */
  readonly exclude?: readonly { readonly selector: string; readonly reason: string }[];
  /** Name of the Allure attachment. */
  readonly name?: string;
}

export interface Violation {
  readonly id: string;
  readonly impact: AxeImpact | null;
  readonly help: string;
  /** Unique targets (a node reported twice counts once). */
  readonly nodes: number;
  /** First three targets only; never the full HTML. */
  readonly targets: readonly string[];
}

export const SERIOUS_IMPACTS: readonly (AxeImpact | null)[] = ['serious', 'critical'];

/**
 * Runs axe with the project's WCAG tags. Fails when axe analyzed nothing
 * (no passing rule), so an empty or not-yet-rendered page never reads as "0 violations".
 */
export async function scanA11y(page: Page, options: ScanOptions = {}): Promise<Violation[]> {
  const builder = (options.exclude ?? []).reduce(
    (b, { selector }) => b.exclude(selector),
    new AxeBuilder({ page }).withTags([...WCAG_TAGS]),
  );
  const { violations, passes } = await builder.analyze();
  if (passes.length === 0) {
    throw new Error(
      `axe analyzed nothing on ${page.url()}: no rule passed, the page is empty or not rendered.`,
    );
  }
  const summary: Violation[] = violations.map((v) => {
    const targets = [...new Set(v.nodes.map((n) => n.target.join(' ')))];
    return {
      id: v.id,
      impact: v.impact ?? null,
      help: v.help,
      nodes: targets.length,
      targets: targets.slice(0, 3),
    };
  });
  await attachJson(options.name ?? 'axe-violations', summary);
  return summary;
}

/** Only `serious` and `critical` violations. */
export function seriousOnly(violations: readonly Violation[]): Violation[] {
  return violations.filter((v) => SERIOUS_IMPACTS.includes(v.impact));
}

/** Collapses violations into `{ ruleId: nodeCount }`. */
export function toBaseline(violations: readonly Violation[]): ViolationBaseline {
  return Object.fromEntries(violations.map((v) => [v.id, v.nodes]));
}

/**
 * Compares the actual violations with an exact baseline. Returns readable lines
 * describing every difference; an empty array means they match.
 */
export function diffBaseline(expected: ViolationBaseline, actual: ViolationBaseline): string[] {
  const lines: string[] = [];
  for (const id of Object.keys(actual).sort()) {
    const now = actual[id];
    if (now === undefined) throw new Error(`Missing actual count for rule "${id}"`);
    const before = expected[id];
    if (before === undefined)
      lines.push(`NEW rule "${id}": ${now} node(s), not in the baseline (regression).`);
    else if (now > before) lines.push(`WORSE rule "${id}": ${before} -> ${now} node(s) (regression).`);
    else if (now < before) lines.push(`FIXED rule "${id}": ${before} -> ${now} node(s). Lower the baseline.`);
  }
  for (const id of Object.keys(expected).sort()) {
    if (actual[id] === undefined)
      lines.push(`FIXED rule "${id}": ${expected[id]} -> 0 node(s). Remove it from the baseline.`);
  }
  return lines;
}
