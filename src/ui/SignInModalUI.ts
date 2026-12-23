import { Target } from './Target';

const modal = Target.the('the sign-in modal').locatedBy((page) => page.locator('#authModal'));
const inModal = (description: string, id: string): Target =>
  Target.the(description).locatedBy((page) => modal.locate(page).locator(id));

/**
 * Auth modal (`#authModal`) opened from the header "Sign In" link, with a login tab and a
 * "Create Account" tab (there is no password confirmation field).
 *
 * Locators: the labels are not associated with their inputs (`<label>` without `for`) and
 * password inputs have no role, so the fields use their stable `#id` (CSS). The tabs share their
 * name with the submit buttons, so they are scoped to `.auth-tabs`.
 */
export const SignInModalUI = {
  root: modal,
  closeButton: Target.the('the close (×) button of the sign-in modal').locatedBy(
    (page) => modal.locate(page).getByText('×', { exact: true }), // a bare <span>, not a button
  ),
  signInTab: Target.the('the Sign In tab').locatedBy((page) =>
    modal.locate(page).locator('.auth-tabs').getByRole('button', { name: 'Sign In' }),
  ),
  createAccountTab: Target.the('the Create Account tab').locatedBy((page) =>
    modal.locate(page).locator('.auth-tabs').getByRole('button', { name: 'Create Account' }),
  ),

  loginEmailInput: inModal('the login email field', '#loginEmail'),
  loginPasswordInput: inModal('the login password field', '#loginPassword'),
  loginSubmitButton: Target.the('the Sign In button of the login form').locatedBy((page) =>
    modal.locate(page).locator('#loginForm').getByRole('button', { name: 'Sign In' }),
  ),

  firstNameInput: inModal('the registration first name field', '#regFirstName'),
  lastNameInput: inModal('the registration last name field', '#regLastName'),
  registerEmailInput: inModal('the registration email field', '#regEmail'),
  registerPasswordInput: inModal('the registration password field', '#regPassword'),
  registerSubmitButton: Target.the('the Create Account button of the registration form').locatedBy((page) =>
    modal.locate(page).locator('#registrationForm').getByRole('button', { name: 'Create Account' }),
  ),
};
