import { test, expect } from '@fixtures';
import { Newsletter, NewsletterSubscribers, ProductCards } from '@questions';
import { Navigate, SubscribeToNewsletter } from '@tasks';
import { HomeUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const INVALID_EMAIL = 'not-an-email';
/** Browser wording differs (chromium mentions '@', firefox and webkit 'email address'). */
const INVALID_EMAIL_MESSAGE = /@|email/i;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

test.describe('Home', { tag: ['@home'] }, () => {
  test.beforeEach(async ({ shopper }) => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Home', owner: 'qa-team' });
    await shopper.attemptsTo(Navigate.toHome());
  });

  test(
    'LUMA-19 an invalid newsletter email is not subscribed',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Newsletter', severity: Severity.MINOR, tms: 'LUMA-19' });

      // The field is type=email and required: the browser blocks the submit, with no alert.
      await shopper.attemptsTo(SubscribeToNewsletter.withEmail(INVALID_EMAIL));

      await expect.poll(() => shopper.asks(Newsletter.validationMessage())).toMatch(INVALID_EMAIL_MESSAGE);
      await expect(shopper.sees(HomeUI.newsletterMessage)).toBeEmpty();
      await expect.poll(() => shopper.asks(NewsletterSubscribers.all())).toEqual([]);
    },
  );

  test(
    'LUMA-20 a valid newsletter email is subscribed',
    { tag: ['@regression'] },
    async ({ shopper, user }) => {
      await allureMeta({ story: 'Newsletter', severity: Severity.MINOR, tms: 'LUMA-20' });

      await shopper.attemptsTo(SubscribeToNewsletter.withEmail(user.email));

      await expect(shopper.sees(HomeUI.newsletterMessage)).toHaveText('Thank you for subscribing!');
      await expect.poll(() => shopper.asks(NewsletterSubscribers.all())).toEqual([user.email]);
    },
  );

  test(
    'LUMA-28 Hot Sellers has no repeated products',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Hot Sellers', severity: Severity.MINOR, tms: 'LUMA-28' });
      markKnownDefect(testInfo, {
        id: 'LUMA-28',
        summary: '"Lucia Cross-Fit Bra" aparece dos veces en Hot Sellers',
        errorPattern: /Expected: 8\s+Received: 7/,
      });
      await expect(shopper.sees(HomeUI.hotSellers.cards)).toHaveCount(8);
      await expect(shopper.sees(HomeUI.hotSellers.cards).first()).toBeVisible();

      const names = await shopper.asks(ProductCards.namesIn(HomeUI.hotSellers));
      expect(names).toHaveLength(8);

      expect(new Set(names).size).toBe(names.length);
    },
  );

  test(
    'LUMA-30 header and footer have no dead links',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Links', severity: Severity.MINOR, tms: 'LUMA-30' });
      markKnownDefect(testInfo, {
        id: 'LUMA-30',
        summary:
          'Sale, Our Story, Careers, Press, Contact Us, Shipping & Returns, Size Guide, Wishlist y redes apuntan a "#"',
        errorPattern: /a\[href="#"\][\s\S]*Expected: 0\s+Received: \d+/,
      });
      await expect(shopper.sees(HomeUI.hotSellers.cards).first()).toBeVisible();

      // "Sign In" also uses href="#" but it opens the modal, so it is not counted.
      await expect(shopper.sees(HomeUI.deadLinks)).toHaveCount(0);
    },
  );

  test(
    'LUMA-32 social links have an accessible name',
    { tag: ['@regression', '@a11y', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Social links', severity: Severity.MINOR, tms: 'LUMA-32' });
      markKnownDefect(testInfo, {
        id: 'LUMA-32',
        summary: 'los 4 enlaces de "Follow Us" son solo un icono, sin nombre accesible',
        // The icon font leaves a private-use glyph as the whole name: no letters or digits between the quotes.
        errorPattern: /toHaveAccessibleName[\s\S]*Received string:\s+"[^"\p{L}\p{N}]*"/u,
      });
      await expect(shopper.sees(HomeUI.socialLinks)).toHaveCount(4);

      // The icon font injects a private-use glyph into the name; a real name has letters or digits.
      for (let index = 0; index < 4; index++) {
        await expect(shopper.sees(HomeUI.socialLinks).nth(index)).toHaveAccessibleName(LETTER_OR_DIGIT);
      }
    },
  );
});
