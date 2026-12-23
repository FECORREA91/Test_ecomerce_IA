import { Click } from '../interactions/Click';
import { Open } from '../interactions/Browser';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import type { Category } from '../ui/CategoryUI';
import { HeaderUI } from '../ui/HeaderUI';
import type { NavItem } from '../ui/HeaderUI';

const opens = (description: string, path: string): Activity => Task.where(description, Open.path(path));

/** Direct visits by URL (arrange) and navigation through the header (act). */
export const Navigate = {
  toHome: (): Activity => opens('opens the home page', '/'),
  toCategory: (category: Category = 'women'): Activity =>
    opens(`opens the ${category} category`, `/category-${category}.html`),
  toProduct: (sku: string): Activity =>
    opens(`opens product ${sku}`, `/product.html?id=${encodeURIComponent(sku)}`),
  toCart: (): Activity => opens('opens the cart', '/cart.html'),
  toCheckout: (): Activity => opens('opens the checkout', '/checkout.html'),
  toAccount: (): Activity => opens('opens My Account', '/account.html'),
  toOrderConfirmation: (): Activity => opens('opens the order confirmation', '/order-confirmation.html'),

  usingTheMainMenu: (item: NavItem): Activity =>
    Task.where(`goes to "${item}" from the main navigation`, Click.on(HeaderUI.navLink(item))),
  toCartFromTheHeader: (): Activity =>
    Task.where('opens the cart from the header', Click.on(HeaderUI.cartLink)),
  toMyAccountFromTheHeader: (): Activity =>
    Task.where('opens My Account from the header', Click.on(HeaderUI.myAccountLink)),
};
