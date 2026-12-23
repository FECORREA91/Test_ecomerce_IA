import { test, expect } from '@fixtures';
import { LastDialog, StoredSession, StoredUsers } from '@questions';
import { Navigate, Register, Seed, SignIn, SignOut } from '@tasks';
import { HeaderUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const WRONG_PASSWORD_SUFFIX = '-wrong';

test.describe('Auth', { tag: ['@auth'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Auth', owner: 'qa-team' });
  });

  test('LUMA-04 a visitor registers and is signed in', { tag: ['@smoke'] }, async ({ shopper, user }) => {
    await allureMeta({ story: 'Registration', severity: Severity.CRITICAL, tms: 'LUMA-04' });
    await shopper.attemptsTo(Navigate.toHome());

    await shopper.attemptsTo(Register.withAccount(user));

    expect(await shopper.asks(LastDialog.message())).toBe('Registration successful! You are now logged in.');
    await expect(shopper.sees(HeaderUI.signOutLink)).toBeVisible();
    await expect(shopper.sees(HeaderUI.myAccountLink)).toBeVisible();
    await expect(shopper.sees(HeaderUI.signInLink)).toBeHidden();
    await expect.poll(() => shopper.asks(StoredUsers.emails())).toEqual([user.email]);
    await expect.poll(() => shopper.asks(StoredSession.email())).toBe(user.email);
  });

  test('LUMA-05 a registered user signs in', { tag: ['@smoke'] }, async ({ shopper, user }) => {
    await allureMeta({ story: 'Login', severity: Severity.CRITICAL, tms: 'LUMA-05' });
    await shopper.attemptsTo(Seed.user(user), Navigate.toHome());

    await shopper.attemptsTo(SignIn.withCredentials(user.email, user.password));

    expect(await shopper.asks(LastDialog.message())).toBe('Login successful!');
    await expect(shopper.sees(HeaderUI.signOutLink)).toBeVisible();
    await expect(shopper.sees(HeaderUI.signInLink)).toBeHidden();
    await expect.poll(() => shopper.asks(StoredSession.email())).toBe(user.email);
  });

  test('LUMA-06 a signed-in user signs out', { tag: ['@smoke'] }, async ({ shopper, user }) => {
    await allureMeta({ story: 'Logout', severity: Severity.CRITICAL, tms: 'LUMA-06' });
    await shopper.attemptsTo(Seed.session(user), Navigate.toHome());
    await expect(shopper.sees(HeaderUI.signOutLink)).toBeVisible();

    await shopper.attemptsTo(SignOut.confirming());

    expect(await shopper.asks(LastDialog.message())).toBe('Are you sure you want to sign out?');
    await expect(shopper.sees(HeaderUI.signInLink)).toBeVisible();
    await expect(shopper.sees(HeaderUI.signOutLink)).toBeHidden();
    await expect.poll(() => shopper.asks(StoredSession.current())).toBeNull();
    await expect.poll(() => shopper.asks(StoredUsers.emails())).toEqual([user.email]);
  });

  test(
    'LUMA-17 registering an existing email is rejected',
    { tag: ['@regression'] },
    async ({ shopper, user }) => {
      await allureMeta({ story: 'Registration', severity: Severity.CRITICAL, tms: 'LUMA-17' });
      await shopper.attemptsTo(Seed.user(user), Navigate.toHome());

      await shopper.attemptsTo(Register.withAccount(user));

      expect(await shopper.asks(LastDialog.message())).toBe('Email already registered');
      await expect.poll(async () => (await shopper.asks(StoredUsers.all())).length).toBe(1);
      await expect.poll(() => shopper.asks(StoredSession.current())).toBeNull();
    },
  );

  test('LUMA-18 a wrong password does not sign in', { tag: ['@regression'] }, async ({ shopper, user }) => {
    await allureMeta({ story: 'Login', severity: Severity.CRITICAL, tms: 'LUMA-18' });
    await shopper.attemptsTo(Seed.user(user), Navigate.toHome());

    await shopper.attemptsTo(SignIn.withCredentials(user.email, `${user.password}${WRONG_PASSWORD_SUFFIX}`));

    expect(await shopper.asks(LastDialog.message())).toBe('Invalid email or password');
    await expect(shopper.sees(HeaderUI.signOutLink)).toBeHidden();
    await expect.poll(() => shopper.asks(StoredSession.current())).toBeNull();
  });

  test(
    'LUMA-33 the stored password is not reversible Base64',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper, user }, testInfo) => {
      await allureMeta({ story: 'Credential storage', severity: Severity.NORMAL, tms: 'LUMA-33' });
      markKnownDefect(testInfo, {
        id: 'LUMA-33',
        summary: 'la contraseña se guarda en localStorage como btoa(password), reversible',
        errorPattern: /Expected: false\s+Received: true/,
      });
      await shopper.attemptsTo(Navigate.toHome(), Register.withAccount(user));
      await expect(shopper.sees(HeaderUI.signOutLink)).toBeVisible();
      await expect.poll(async () => (await shopper.asks(StoredUsers.all())).length).toBe(1);

      // A boolean, so neither the password nor its encoding reaches the report.
      await expect.poll(() => shopper.asks(StoredUsers.storePasswordAsBase64For(user))).toBe(false);
    },
  );
});
