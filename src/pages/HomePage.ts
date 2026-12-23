import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { ProductCardComponent } from '../components/ProductCardComponent';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly path = '/';

  readonly header: HeaderComponent;
  /** Hero banner (`section.hero`, no role or label): the class is the only hook; used for component screenshots. */
  readonly hero: Locator;
  readonly heroHeading: Locator;
  readonly heroShopLink: Locator;
  readonly hotSellersHeading: Locator;
  readonly hotSellers: ProductCardComponent;
  private readonly newsletterEmailInput: Locator;
  private readonly newsletterSubscribeButton: Locator;
  readonly newsletterMessage: Locator;
  readonly socialLinks: Locator;
  /** Header, navigation and footer links that go nowhere (`href="#"`), except the "Sign In" modal trigger. */
  readonly deadLinks: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.hero = page.locator('section.hero');
    this.heroHeading = page.getByRole('heading', { name: 'New Luma Yoga Collection', level: 1 });
    this.heroShopLink = page.getByRole('link', { name: 'Shop New Yoga' });
    this.hotSellersHeading = page.getByRole('heading', { name: 'Hot Sellers' });
    this.hotSellers = new ProductCardComponent(page.locator('section', { has: this.hotSellersHeading }));
    this.newsletterEmailInput = page.getByRole('textbox', { name: 'Enter your email address' });
    this.newsletterSubscribeButton = page.getByRole('button', { name: 'Subscribe' });
    // Plain div without role that shows "Thank you for subscribing!" / "You are already subscribed!".
    this.newsletterMessage = page.locator('.newsletter-message');
    // The "Follow Us" links have no text or name to match: the container class is the only hook.
    this.socialLinks = page.locator('.social-links a');
    // Matching on the raw href attribute is the only way to find placeholder links.
    this.deadLinks = page
      .getByRole('banner')
      .or(page.getByRole('contentinfo'))
      .locator('a[href="#"]')
      .filter({ hasNotText: 'Sign In' });
  }

  /**
   * Validation message of the newsletter email field; empty when the value is valid.
   * `evaluate` is unavoidable: `validationMessage` is a DOM property the Locator API does not expose.
   */
  async newsletterValidationMessage(): Promise<string> {
    return this.newsletterEmailInput.evaluate((input: HTMLInputElement) => input.validationMessage);
  }

  /**
   * Starts at the hero link and presses Tab until a Hot Sellers card has the focus
   * (up to `maxPresses`); if it does, presses Enter on it. Returns whether a card got the focus.
   */
  @step('Reach a Hot Sellers card with the keyboard and open it')
  async openHotSellerWithKeyboard(maxPresses = 40): Promise<boolean> {
    const focusedCard = this.hotSellers.cards.and(this.page.locator(':focus'));
    await this.heroShopLink.focus();
    for (let press = 0; press < maxPresses; press++) {
      await this.page.keyboard.press('Tab');
      if ((await focusedCard.count()) > 0) {
        await this.page.keyboard.press('Enter');
        return true;
      }
    }
    return false;
  }

  /** Link of one of the four promo banners, e.g. "Shop Pants". */
  promoLink(name: string): Locator {
    return this.page.getByRole('link', { name, exact: true });
  }

  @step('Subscribe "{0}" to the newsletter')
  async subscribeToNewsletter(email: string): Promise<void> {
    await this.newsletterEmailInput.fill(email);
    await this.newsletterSubscribeButton.click();
  }

  @step('Open "{0}" from Hot Sellers')
  async openHotSeller(name: string): Promise<void> {
    await this.hotSellers.open(name);
  }
}
