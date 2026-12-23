import { productCardsIn } from './ProductCardsUI';
import { Target } from './Target';

const hotSellersHeading = Target.the('the Hot Sellers heading').locatedBy((page) =>
  page.getByRole('heading', { name: 'Hot Sellers' }),
);

export const HomeUI = {
  /** Hero banner (`section.hero`, no role or label): the class is the only hook; used for component screenshots. */
  hero: Target.the('the hero banner').locatedBy((page) => page.locator('section.hero')),
  heroHeading: Target.the('the hero heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'New Luma Yoga Collection', level: 1 }),
  ),
  heroShopLink: Target.the('the Shop New Yoga link').locatedBy((page) =>
    page.getByRole('link', { name: 'Shop New Yoga' }),
  ),
  hotSellersHeading,
  hotSellers: productCardsIn(
    'Hot Sellers',
    Target.the('the Hot Sellers section').locatedBy((page) =>
      page.locator('section', { has: hotSellersHeading.locate(page) }),
    ),
  ),
  /** Link of one of the four promo banners, e.g. "Shop Pants". */
  promoLink: (name: string): Target =>
    Target.the(`the "${name}" promo link`).locatedBy((page) => page.getByRole('link', { name, exact: true })),
  newsletterEmailInput: Target.the('the newsletter email field').locatedBy((page) =>
    page.getByRole('textbox', { name: 'Enter your email address' }),
  ),
  newsletterSubscribeButton: Target.the('the Subscribe button').locatedBy((page) =>
    page.getByRole('button', { name: 'Subscribe' }),
  ),
  // Plain div without role that shows "Thank you for subscribing!" / "You are already subscribed!".
  newsletterMessage: Target.the('the newsletter message').locatedBy((page) =>
    page.locator('.newsletter-message'),
  ),
  // The "Follow Us" links have no text or name to match: the container class is the only hook.
  socialLinks: Target.the('the social links').locatedBy((page) => page.locator('.social-links a')),
  /** Header, navigation and footer links that go nowhere (`href="#"`), except the "Sign In" modal trigger. */
  deadLinks: Target.the('the dead header and footer links').locatedBy((page) =>
    // Matching on the raw href attribute is the only way to find placeholder links.
    page
      .getByRole('banner')
      .or(page.getByRole('contentinfo'))
      .locator('a[href="#"]')
      .filter({ hasNotText: 'Sign In' }),
  ),
};
