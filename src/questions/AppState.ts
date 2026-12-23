import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import { InspectDataLayer } from '../abilities/InspectDataLayer';
import { ManageBrowserStorage } from '../abilities/ManageBrowserStorage';
import type { NewUser } from '../data/customer';
import type { DataLayerEvent, StoredSession as Session, StoredUser } from '../data/storage';
import { Question } from '../screenplay/Question';
import { scanA11y, seriousOnly, toBaseline } from '../utils/a11y';
import type { ViolationBaseline } from '../utils/a11y';

/** What the app keeps in `localStorage`, behind the UI. */
export const StoredUsers = {
  all: (): Question<StoredUser[]> =>
    Question.about('the stored users', (actor) => ManageBrowserStorage.as(actor).read.users()),
  emails: (): Question<string[]> =>
    Question.about('the emails of the stored users', async (actor) =>
      (await ManageBrowserStorage.as(actor).read.users()).map((user) => user.email),
    ),
  /**
   * True when the stored password of `user` is `btoa(password)`. A boolean, so the secret never
   * reaches a failure message. Throws when the user is not stored.
   */
  storePasswordAsBase64For: (user: NewUser): Question<boolean> =>
    Question.about(`whether the password of ${user.email} is stored as Base64`, (actor) =>
      ManageBrowserStorage.as(actor).read.storesPasswordAsBase64(user),
    ),
};

export const StoredSession = {
  /** The signed-in user (`lumaUser`), or `null` without a session. */
  current: (): Question<Session | null> =>
    Question.about('the stored session', (actor) => ManageBrowserStorage.as(actor).read.session()),
  email: (): Question<string | undefined> =>
    Question.about(
      'the email of the stored session',
      async (actor) => (await ManageBrowserStorage.as(actor).read.session())?.email,
    ),
};

export const NewsletterSubscribers = {
  all: (): Question<string[]> =>
    Question.about('the newsletter subscribers', (actor) =>
      ManageBrowserStorage.as(actor).read.newsletterSubscribers(),
    ),
};

/** Events in `window.adobeDataLayer` of the current page. */
export const AnalyticsEvents = {
  named: (name: string): Question<DataLayerEvent[]> =>
    Question.about(`the "${name}" analytics events`, (actor) =>
      InspectDataLayer.as(actor).dataLayer.eventsOf(name),
    ),
};

/** Events kept across navigations; needs `RecordAnalytics.acrossPages()` before the first navigation. */
export const RecordedAnalyticsEvents = {
  named: (name: string): Question<DataLayerEvent[]> =>
    Question.about(`the recorded "${name}" analytics events`, (actor) =>
      InspectDataLayer.as(actor).dataLayer.recordedEventsOf(name),
    ),
};

export const AccessibilityViolations = {
  /**
   * Runs axe (WCAG 2.2 AA tags) on the current page and returns the serious/critical violations
   * as `{ ruleId: uniqueNodeCount }`. Attaches the summary to Allure as `name`.
   */
  seriousAndCritical: (name: string): Question<ViolationBaseline> =>
    Question.about(`the serious/critical axe violations (${name})`, async (actor) =>
      toBaseline(seriousOnly(await scanA11y(BrowseTheWeb.as(actor).page, { name }))),
    ),
};
