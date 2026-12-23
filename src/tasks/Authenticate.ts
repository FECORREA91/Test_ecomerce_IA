import type { NewUser } from '../data/customer';
import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { HeaderUI } from '../ui/HeaderUI';
import { SignInModalUI } from '../ui/SignInModalUI';

/*
 * Outcomes are native alerts, not DOM messages: every task answers the dialog and the spec reads
 * its text with `LastDialog.message()` ("Login successful!", "Invalid email or password",
 * "Registration successful! You are now logged in.", "Email already registered").
 * Empty fields are stopped by HTML5 validation and raise no alert: do not use empty values.
 * Passwords never reach a step title (`masked`).
 */

export const Register = {
  /** Opens the modal from the header and creates the account (the app signs the new user in). */
  withAccount: (user: NewUser): Activity =>
    Task.where(
      `registers the account ${user.email}`,
      Click.on(HeaderUI.signInLink),
      Click.on(SignInModalUI.createAccountTab),
      Enter.theValue(user.firstName).into(SignInModalUI.firstNameInput),
      Enter.theValue(user.lastName).into(SignInModalUI.lastNameInput),
      Enter.theValue(user.email).into(SignInModalUI.registerEmailInput),
      Enter.theValue(user.password, { masked: true }).into(SignInModalUI.registerPasswordInput),
      Click.on(SignInModalUI.registerSubmitButton).acceptingTheDialog(),
    ),
};

export const SignIn = {
  /** Opens the modal from the header and logs in. */
  withCredentials: (email: string, password: string): Activity =>
    Task.where(
      `signs in as ${email}`,
      Click.on(HeaderUI.signInLink),
      Click.on(SignInModalUI.signInTab),
      Enter.theValue(email).into(SignInModalUI.loginEmailInput),
      Enter.theValue(password, { masked: true }).into(SignInModalUI.loginPasswordInput),
      Click.on(SignInModalUI.loginSubmitButton).acceptingTheDialog(),
    ),
};

export const SignOut = {
  /** Clicks "Sign Out" and confirms ("Are you sure you want to sign out?"). */
  confirming: (): Activity => Task.where('signs out', Click.on(HeaderUI.signOutLink).acceptingTheDialog()),
  /** Clicks "Sign Out" and cancels the confirmation: the session stays. */
  cancelling: (): Activity =>
    Task.where('starts to sign out and cancels', Click.on(HeaderUI.signOutLink).dismissingTheDialog()),
};

export const CloseSignInModal = (): Activity =>
  Task.where('closes the sign-in modal', Click.on(SignInModalUI.closeButton));
