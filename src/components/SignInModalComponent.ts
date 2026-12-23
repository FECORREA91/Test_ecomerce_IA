import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '../data/customer';
import { handleDialogDuring } from '../utils/dialog';
import { step } from '../utils/step';

/**
 * Auth modal (`#authModal`) opened from the header "Sign In" link, with a login
 * tab and a "Create Account" tab (there is no password confirmation field).
 *
 * Outcomes are native alerts, not DOM messages, so `login` and `register`
 * return the alert text: "Login successful!", "Invalid email or password",
 * "Registration successful! You are now logged in." or "Email already registered".
 * Empty fields are stopped by HTML5 validation and raise no alert, so do not
 * call these actions with empty values.
 *
 * Locators: the labels are not associated with their inputs (`<label>` without
 * `for`) and password inputs have no role, so the fields use their stable `#id`
 * (CSS). The tabs share their name with the submit buttons, so they are scoped to
 * `.auth-tabs`.
 */
export class SignInModalComponent {
  readonly root: Locator;
  private readonly closeButton: Locator;
  private readonly signInTab: Locator;
  private readonly createAccountTab: Locator;

  private readonly loginForm: Locator;
  private readonly loginEmailInput: Locator;
  private readonly loginPasswordInput: Locator;
  private readonly loginSubmitButton: Locator;

  private readonly registerForm: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  private readonly registerEmailInput: Locator;
  private readonly registerPasswordInput: Locator;
  private readonly registerSubmitButton: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator('#authModal');
    this.closeButton = this.root.getByText('×', { exact: true }); // a bare <span>, not a button
    const tabs = this.root.locator('.auth-tabs');
    this.signInTab = tabs.getByRole('button', { name: 'Sign In' });
    this.createAccountTab = tabs.getByRole('button', { name: 'Create Account' });

    this.loginForm = this.root.locator('#loginForm');
    this.loginEmailInput = this.root.locator('#loginEmail');
    this.loginPasswordInput = this.root.locator('#loginPassword');
    this.loginSubmitButton = this.loginForm.getByRole('button', { name: 'Sign In' });

    this.registerForm = this.root.locator('#registrationForm');
    this.firstNameInput = this.root.locator('#regFirstName');
    this.lastNameInput = this.root.locator('#regLastName');
    this.registerEmailInput = this.root.locator('#regEmail');
    this.registerPasswordInput = this.root.locator('#regPassword');
    this.registerSubmitButton = this.registerForm.getByRole('button', { name: 'Create Account' });
  }

  /** Fills and submits the login tab. Returns the alert text. */
  @step('Log in as "{0}"')
  async login(email: string, password: string): Promise<string> {
    await this.signInTab.click();
    await this.loginEmailInput.fill(email);
    await this.loginPasswordInput.fill(password);
    return handleDialogDuring(this.page, () => this.loginSubmitButton.click());
  }

  /** Fills and submits the "Create Account" tab. Returns the alert text. */
  @step('Register a new account')
  async register(user: NewUser): Promise<string> {
    await this.createAccountTab.click();
    await this.firstNameInput.fill(user.firstName);
    await this.lastNameInput.fill(user.lastName);
    await this.registerEmailInput.fill(user.email);
    await this.registerPasswordInput.fill(user.password);
    return handleDialogDuring(this.page, () => this.registerSubmitButton.click());
  }

  @step('Close the sign-in modal')
  async close(): Promise<void> {
    await this.closeButton.click();
  }
}
