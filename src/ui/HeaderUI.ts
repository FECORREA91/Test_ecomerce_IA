import { Target } from './Target';

export type NavItem = "What's New" | 'Women' | 'Men' | 'Gear' | 'Training' | 'Sale';

const banner = Target.the('the site header').locatedBy((page) => page.getByRole('banner'));
const navigation = Target.the('the main navigation').locatedBy((page) =>
  banner.locate(page).getByRole('navigation'),
);

/**
 * Site header (`<header>` = banner): logo, main navigation, search, cart link and the account
 * links, which swap between "Sign In" (anonymous) and "My Account" / "Sign Out" (logged in).
 */
export const HeaderUI = {
  root: banner,
  signInLink: Target.the('the Sign In link').locatedBy((page) =>
    banner.locate(page).getByRole('link', { name: 'Sign In' }),
  ),
  myAccountLink: Target.the('the My Account link').locatedBy((page) =>
    banner.locate(page).getByRole('link', { name: 'My Account' }),
  ),
  signOutLink: Target.the('the Sign Out link').locatedBy((page) =>
    banner.locate(page).getByRole('link', { name: 'Sign Out' }),
  ),
  logo: Target.the('the Luma logo').locatedBy((page) =>
    banner.locate(page).getByRole('link', { name: 'Luma' }),
  ),
  navLink: (item: NavItem): Target =>
    Target.the(`the "${item}" menu link`).locatedBy((page) =>
      navigation.locate(page).getByRole('link', { name: item, exact: item === 'Men' }),
    ),
  searchInput: Target.the('the store search box').locatedBy((page) =>
    banner.locate(page).getByRole('textbox', { name: 'Search entire store here...' }),
  ),
  // The cart link has no text, only an icon glyph and the counter, so there is
  // no usable accessible name: the class and the counter's #id are the stable hooks.
  cartLink: Target.the('the cart link').locatedBy((page) => banner.locate(page).locator('a.cart-link')),
  cartCount: Target.the('the cart badge').locatedBy((page) => banner.locate(page).locator('#cartCount')),
};
