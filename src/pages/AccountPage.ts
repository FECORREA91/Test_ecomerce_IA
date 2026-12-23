import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { handleDialogDuring } from '../utils/dialog';
import { parsePrice } from '../utils/price';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export type AccountSection = 'Dashboard' | 'My Orders' | 'Account Information' | 'Address Book';

export interface ProfileUpdate {
  readonly firstName?: string;
  readonly lastName?: string;
  readonly email?: string;
}

/**
 * "My Account". It requires a session: an anonymous visit raises the alert
 * "Please log in to access your account" and redirects to the home page.
 */
export class AccountPage extends BasePage {
  protected readonly path = '/account.html';

  readonly header: HeaderComponent;
  readonly heading: Locator;
  private readonly sidebar: Locator;

  // Dashboard
  readonly accountName: Locator;
  readonly dashboardEmail: Locator;
  readonly recentOrdersCount: Locator;

  // Orders
  readonly ordersHeading: Locator;
  private readonly orderCards: Locator;
  readonly noOrdersMessage: Locator;

  // Account information
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  private readonly saveChangesButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.heading = page.getByRole('heading', { name: 'My Account', level: 1 });
    // Scoped because the footer also has "Account Dashboard" / "Orders" links.
    this.sidebar = page.getByRole('complementary');

    // CSS (#id / class): dashboard values and order cards are bare spans/divs without role, and the
    // profile <label>s have no `for`, so getByLabel cannot reach the inputs.
    this.accountName = page.locator('#accountName');
    this.dashboardEmail = page.locator('#dashboardEmail');
    this.recentOrdersCount = page.locator('#recentOrdersCount');

    this.ordersHeading = page.getByRole('heading', { name: 'My Orders' });
    this.orderCards = page.locator('#ordersContainer .order-card');
    this.noOrdersMessage = page.getByText('You have no orders yet.');

    this.firstNameInput = page.locator('#infoFirstName');
    this.lastNameInput = page.locator('#infoLastName');
    this.emailInput = page.locator('#infoEmail');
    this.saveChangesButton = page.getByRole('button', { name: 'Save Changes' });
  }

  sectionLink(section: AccountSection): Locator {
    return this.sidebar.getByRole('link', { name: section });
  }

  /** Card of one order, found by its number ("ORD..."). */
  orderCard(orderNumber: string): Locator {
    return this.orderCards.filter({ hasText: orderNumber });
  }

  async orderNumbers(): Promise<string[]> {
    const headers = await this.orderCards.getByText(/^Order #/).allInnerTexts();
    return headers.map((text) => text.replace('Order #', '').trim());
  }

  async orderStatus(orderNumber: string): Promise<string> {
    const text = await this.orderCard(orderNumber)
      .getByText(/Status:/)
      .innerText();
    return text.replace('Status:', '').trim();
  }

  /** Total of the order (the bold amount in the card header). */
  async orderTotal(orderNumber: string): Promise<number> {
    return parsePrice(await this.orderCard(orderNumber).locator('.order-header strong').last().innerText());
  }

  @step('Open "{0}" in My Account')
  async openSection(section: AccountSection): Promise<void> {
    await this.sectionLink(section).click();
  }

  /** Saves the profile form. Returns the alert text ("Profile updated successfully!"). */
  @step('Update the profile')
  async updateProfile(update: ProfileUpdate): Promise<string> {
    await this.openSection('Account Information');
    if (update.firstName !== undefined) await this.firstNameInput.fill(update.firstName);
    if (update.lastName !== undefined) await this.lastNameInput.fill(update.lastName);
    if (update.email !== undefined) await this.emailInput.fill(update.email);
    return handleDialogDuring(this.page, () => this.saveChangesButton.click());
  }
}
