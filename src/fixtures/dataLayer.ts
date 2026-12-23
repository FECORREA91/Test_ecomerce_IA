import { test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readSurvivingNavigation } from '@utils/navigation';
import { checkList, isDataLayerEvent, parseStoredList } from '@data/storage';
import type { DataLayerEvent } from '@data/storage';

const RECORD_KEY = '__qaDataLayerEvents';

export interface DataLayer {
  events(): Promise<DataLayerEvent[]>;
  eventsOf(name: string): Promise<DataLayerEvent[]>;
  /**
   * `adobeDataLayer` lives in memory and is lost on every navigation, and the app
   * reloads or redirects right after login, registration, logout and search.
   * Call before `goto` to also keep every event across pages, then read them with `recordedEventsOf`.
   * Idempotent: calling it again does not add a second listener.
   */
  recordAcrossPages(): Promise<void>;
  recordedEventsOf(name: string): Promise<DataLayerEvent[]>;
}

function createDataLayer(page: Page): DataLayer {
  let recording = false;
  const events = async (): Promise<DataLayerEvent[]> => {
    const entries = await readSurvivingNavigation(page, () =>
      page.evaluate(() => [...((window as unknown as { adobeDataLayer?: unknown[] }).adobeDataLayer ?? [])]),
    );
    return checkList('window.adobeDataLayer', entries, isDataLayerEvent);
  };
  const recorded = async (): Promise<DataLayerEvent[]> => {
    const raw = await readSurvivingNavigation(page, () =>
      page.evaluate((key) => sessionStorage.getItem(key), RECORD_KEY),
    );
    return parseStoredList(`sessionStorage.${RECORD_KEY}`, raw, isDataLayerEvent);
  };
  return {
    events,
    eventsOf: async (name) => (await events()).filter((entry) => entry.event === name),
    recordAcrossPages: async () => {
      if (recording) return;
      recording = true;
      await page.addInitScript((key) => {
        if (window !== window.top) return;
        // The app dispatches this window event for every data layer push.
        window.addEventListener('adobeDataLayerEvent', (e) => {
          let kept: unknown[] = [];
          try {
            const parsed: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');
            if (Array.isArray(parsed)) kept = parsed;
          } catch {
            // Corrupt record: start again rather than lose the new event.
          }
          kept.push((e as CustomEvent).detail);
          sessionStorage.setItem(key, JSON.stringify(kept));
        });
      }, RECORD_KEY);
    },
    recordedEventsOf: async (name) => (await recorded()).filter((entry) => entry.event === name),
  };
}

export const test = base.extend<{ dataLayer: DataLayer }>({
  dataLayer: async ({ page }, use) => {
    await use(createDataLayer(page));
  },
});
