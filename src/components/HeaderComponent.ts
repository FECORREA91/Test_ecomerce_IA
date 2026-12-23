import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '../data/customer';
import { handleDialogDuring } from '../utils/dialog';
import { step } from '../utils/step';
import { SignInModalComponent } from './SignInModalComponent';

export type NavItem = "What's New" | 'Women' | 'Men' | 'Gear' | 'Training' | 'Sale';

/**
 * Site header (`<header>` = banner): logo, main navigation, search, cart link
 * and the account links, which swap between "Sign In" (anonymous) and
 * "My Account" / "Sign Out" (logged in).
 */
export class HeaderComponent {
  readonly root: Locator;
  private readonly signInModal: SignInModalComponent;

  readonly signInLink: Locator;
  readonly myAccountLink: Locator;
  readonly signOutLink: Locator;

  readonly logo: Locator;
  readonly whatsNewLink: Locator;
  readonly womenLink: Locator;
  readonly menLink: Locator;
  readonly gearLink: Locator;
  readonly trainingLink: Locator;
  readonly saleLink: Locator;

  private readonly searchInput: Locator;
  private readonly cartLink: Locator;
  readonly cartCount: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('banner');
    this.signInModal = new SignInModalComponent(page);

    this.signInLink = this.root.getByRole('link', { name: 'Sign In' });
    this.myAccountLink = this.root.getByRole('link', { name: 'My Account' });
    this.signOutLink = this.root.getByRole('link', { name: 'Sign Out' });

    this.logo = this.root.getByRole('link', { name: 'Luma' });
    const nav = this.root.getByRole('navigation');
    this.whatsNewLink = nav.getByRole('link', { name: "What's New" });
    this.womenLink = nav.getByRole('link', { name: 'Women' });
    this.menLink = nav.getByRole('link', { name: 'Men', exact: true });
    this.gearLink = nav.getByRole('link', { name: 'Gear' });
    this.trainingLink = nav.getByRole('link', { name: 'Training' });
    this.saleLink = nav.getByRole('link', { name: 'Sale' });

    this.searchInput = this.root.getByRole('textbox', { name: 'Search entire store here...' });
    // The cart link has no text, only an icon glyph and the counter, so there is
    // no usable accessible name: the class and the counter's #id are the stable hooks.
    this.cartLink = this.root.locator('a.cart-link');
    this.cartCount = this.root.locator('#cartCount');
  }

  /** Number shown in the cart badge. */
  async cartItemCount(): Promise<number> {
    return Number(await this.cartCount.innerText());
  }

  @step('Go to "{0}" from the main navigation')
  async navigateTo(item: NavItem): Promise<void> {
    await this.root
      .getByRole('navigation')
      .getByRole('link', { name: item, exact: item === 'Men' })
      .click();
  }

  @step('Search the store for "{0}"')
  async search(term: string): Promise<void> {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
  }

  @step('Open the cart')
  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  @step('Open the sign-in modal')
  async openSignIn(): Promise<void> {
    await this.signInLink.click();
  }

  /** Opens the modal and logs in. Returns the alert text. */
  @step('Sign in as "{0}"')
  async signIn(email: string, password: string): Promise<string> {
    await this.signInLink.click();
    return this.signInModal.login(email, password);
  }

  /** Opens the modal and registers (the app logs the new user in). Returns the alert text. */
  @step('Register a new account')
  async register(user: NewUser): Promise<string> {
    await this.signInLink.click();
    return this.signInModal.register(user);
  }

  /** Clicks "Sign Out" and answers the confirm dialog. Returns the dialog text. */
  @step('Sign out')
  async signOut(confirm = true): Promise<string> {
    return handleDialogDuring(this.page, () => this.signOutLink.click(), { accept: confirm });
  }

  @step('Open "My Account"')
  async openMyAccount(): Promise<void> {
    await this.myAccountLink.click();
  }
}
