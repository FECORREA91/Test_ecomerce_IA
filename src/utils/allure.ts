import * as allure from 'allure-js-commons';

export { Severity } from 'allure-js-commons';

export interface AllureMeta {
  epic?: string;
  feature?: string;
  story?: string;
  severity?: allure.Severity;
  owner?: string;
  issue?: string;
  tms?: string;
}

/**
 * Applies Allure labels in one call. Convention:
 * - `beforeEach` sets the suite-level labels (epic, feature, owner).
 * - Each test adds its own labels (story, severity, issue, tms).
 * Tests without an explicit severity are reported as "normal" by Allure.
 */
export async function allureMeta(meta: AllureMeta): Promise<void> {
  if (meta.epic) await allure.epic(meta.epic);
  if (meta.feature) await allure.feature(meta.feature);
  if (meta.story) await allure.story(meta.story);
  if (meta.severity) await allure.severity(meta.severity);
  if (meta.owner) await allure.owner(meta.owner);
  if (meta.issue) await allure.issue(meta.issue);
  if (meta.tms) await allure.tms(meta.tms);
}

/** Attaches a JSON payload (API response, test data) to the current Allure test. */
export async function attachJson(name: string, data: unknown): Promise<void> {
  await allure.attachment(name, JSON.stringify(data, null, 2), allure.ContentType.JSON);
}
