import { test as base } from '@playwright/test';

/** Third-party hosts the tests must never reach: Adobe Launch, RUM and Adobe Experience Cloud beacons. */
const BLOCKED_HOSTS =
  /(^|\.)(assets\.adobedtm\.com|ot\.aem\.live|[^.]+\.adobedc\.net|[^.]+\.demdex\.net|[^.]+\.omtrdc\.net)$/;

/**
 * Auto fixture. Routes and scripts go on the context, not the page, so popups and
 * every other tab of the test are covered too.
 */
export const test = base.extend<{ blockThirdParty: void }>({
  blockThirdParty: [
    async ({ context }, use) => {
      await context.route(
        (url) => BLOCKED_HOSTS.test(url.hostname),
        (route) => route.abort(),
      );
      // Luma ships the Adobe Target "alloy-prehiding" snippet: it inserts
      // `<style id="alloy-prehiding">body { opacity: 0 !important }</style>` and only removes it
      // when Launch loads or after a 3000 ms setTimeout. Launch is blocked on purpose, so every page
      // stayed invisible for 3 s (blank screenshots, axe auditing opacity 0, ~3 s lost per navigation).
      // Remove the style as soon as it is inserted instead of waiting for it.
      await context.addInitScript(() => {
        const remove = (): boolean => {
          const style = document.getElementById('alloy-prehiding');
          style?.remove();
          return style !== null;
        };
        if (remove()) return;
        const observer = new MutationObserver(() => {
          if (remove()) observer.disconnect();
        });
        observer.observe(document, { childList: true, subtree: true });
        // If the snippet never shows up, stop observing once the page has loaded.
        window.addEventListener('load', () => observer.disconnect(), { once: true });
      });
      await use();
    },
    { auto: true },
  ],
});
