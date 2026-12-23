import { test, expect } from '@fixtures';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const WRONG_PASSWORD_SUFFIX = '-wrong';

test.describe('Auth', { tag: ['@auth'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Auth', owner: 'qa-team' });
  });

  test(
    'LUMA-04 a visitor registers and is signed in',
    { tag: ['@smoke'] },
    async ({ homePage, user, storage }) => {
      await allureMeta({ story: 'Registration', severity: Severity.CRITICAL, tms: 'LUMA-04' });
      await homePage.goto();

      const alertText = await homePage.header.register(user);

      expect(alertText).toBe('Registration successful! You are now logged in.');
      await expect(homePage.header.signOutLink).toBeVisible();
      await expect(homePage.header.myAccountLink).toBeVisible();
      await expect(homePage.header.signInLink).toBeHidden();
      await expect.poll(async () => (await storage.users()).map((u) => u.email)).toEqual([user.email]);
      await expect.poll(async () => (await storage.session())?.email).toBe(user.email);
    },
  );

  test(
    'LUMA-05 a registered user signs in',
    { tag: ['@smoke'] },
    async ({ homePage, seed, user, storage }) => {
      await allureMeta({ story: 'Login', severity: Severity.CRITICAL, tms: 'LUMA-05' });
      await seed.user(user);
      await homePage.goto();

      const alertText = await homePage.header.signIn(user.email, user.password);

      expect(alertText).toBe('Login successful!');
      await expect(homePage.header.signOutLink).toBeVisible();
      await expect(homePage.header.signInLink).toBeHidden();
      await expect.poll(async () => (await storage.session())?.email).toBe(user.email);
    },
  );

  test(
    'LUMA-06 a signed-in user signs out',
    { tag: ['@smoke'] },
    async ({ homePage, seed, user, storage }) => {
      await allureMeta({ story: 'Logout', severity: Severity.CRITICAL, tms: 'LUMA-06' });
      await seed.session(user);
      await homePage.goto();
      await expect(homePage.header.signOutLink).toBeVisible();

      const dialogText = await homePage.header.signOut();

      expect(dialogText).toBe('Are you sure you want to sign out?');
      await expect(homePage.header.signInLink).toBeVisible();
      await expect(homePage.header.signOutLink).toBeHidden();
      await expect.poll(() => storage.session()).toBeNull();
      await expect.poll(async () => (await storage.users()).map((u) => u.email)).toEqual([user.email]);
    },
  );

  test(
    'LUMA-17 registering an existing email is rejected',
    { tag: ['@regression'] },
    async ({ homePage, seed, user, storage }) => {
      await allureMeta({ story: 'Registration', severity: Severity.CRITICAL, tms: 'LUMA-17' });
      await seed.user(user);
      await homePage.goto();

      const alertText = await homePage.header.register(user);

      expect(alertText).toBe('Email already registered');
      await expect.poll(async () => (await storage.users()).length).toBe(1);
      await expect.poll(() => storage.session()).toBeNull();
    },
  );

  test(
    'LUMA-18 a wrong password does not sign in',
    { tag: ['@regression'] },
    async ({ homePage, seed, user, storage }) => {
      await allureMeta({ story: 'Login', severity: Severity.CRITICAL, tms: 'LUMA-18' });
      await seed.user(user);
      await homePage.goto();

      const alertText = await homePage.header.signIn(user.email, `${user.password}${WRONG_PASSWORD_SUFFIX}`);

      expect(alertText).toBe('Invalid email or password');
      await expect(homePage.header.signOutLink).toBeHidden();
      await expect.poll(() => storage.session()).toBeNull();
    },
  );

  test(
    'LUMA-33 the stored password is not reversible Base64',
    { tag: ['@regression', '@known-defect'] },
    async ({ homePage, user, storage }, testInfo) => {
      await allureMeta({ story: 'Credential storage', severity: Severity.NORMAL, tms: 'LUMA-33' });
      markKnownDefect(testInfo, {
        id: 'LUMA-33',
        summary: 'la contraseña se guarda en localStorage como btoa(password), reversible',
        errorPattern: /Expected: false\s+Received: true/,
      });
      await homePage.goto();
      await homePage.header.register(user);
      await expect(homePage.header.signOutLink).toBeVisible();
      await expect.poll(async () => (await storage.users()).length).toBe(1);

      // A boolean, so neither the password nor its encoding reaches the report.
      await expect.poll(() => storage.storesPasswordAsBase64(user)).toBe(false);
    },
  );
});
