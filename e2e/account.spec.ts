import type { Page } from '@playwright/test';
import { ACCOUNTS_KEY, DEMO_USER, expect, seedCart, signUp, test } from './helpers';

const accountLabel = (page: Page) => page.getByTestId('account-label');

async function logIn(page: Page, email: string, password: string, path = '/account/login') {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.locator('form').getByRole('button', { name: 'Log in' }).click();
}

test.describe('Demo accounts', () => {
  test('sign-up validation shows each problem and focuses the first one', async ({ page }) => {
    await page.goto('/account/signup');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByTestId('signup-name-error')).toHaveText('Please enter your name.');
    await expect(page.getByTestId('signup-email-error')).toHaveText('Please enter your email address.');
    await expect(page.getByTestId('signup-password-error')).toHaveText('Please choose a password.');
    await expect(page.getByTestId('signup-confirm-error')).toHaveText('Please repeat your password.');
    await expect(page.getByLabel('Name', { exact: true })).toBeFocused();

    await page.getByLabel('Name', { exact: true }).fill('Asha');
    await page.getByLabel('Email', { exact: true }).fill('asha@example.com');
    await page.getByLabel('Password', { exact: true }).fill('short');
    await page.getByLabel('Confirm password', { exact: true }).fill('different');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByTestId('signup-password-error')).toHaveText(
      'Use at least 8 characters, including a letter and a number.',
    );
    await expect(page.getByTestId('signup-confirm-error')).toHaveText('Passwords do not match.');
    await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
  });

  test('sign up → profile; the password is stored only as a salted hash', async ({ page }) => {
    await signUp(page);
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Hi, ${DEMO_USER.name}`);
    await expect(page.getByTestId('profile-email')).toHaveText(DEMO_USER.email);
    await expect(accountLabel(page)).toHaveText('Hi, Asha');
    await expect(page.getByTestId('no-orders')).toBeVisible();

    const stored = (await page.evaluate((k) => localStorage.getItem(k), ACCOUNTS_KEY))!;
    expect(stored).not.toContain(DEMO_USER.password);
    expect(JSON.parse(stored)[0].passwordHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('the same email cannot register twice', async ({ page }) => {
    await signUp(page);
    await page.getByRole('button', { name: 'Log out' }).click();
    await signUp(page, { ...DEMO_USER, email: 'ASHA@example.com' }, { expectSuccess: false });
    await expect(page.getByTestId('signup-email-error')).toHaveText(
      'An account with this email already exists. Try logging in.',
    );
  });

  test('log out, then log in: wrong details give one generic message', async ({ page }) => {
    await signUp(page);
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(accountLabel(page)).toHaveText('Log in');

    // Protected page redirects to log in.
    await page.goto('/account');
    await expect(page).toHaveURL(/\/account\/login\?next=%2Faccount|\/account\/login\?next=\/account/);

    await logIn(page, DEMO_USER.email, 'wrongpass1');
    await expect(page.getByTestId('login-error')).toHaveText('Email or password is incorrect.');
    await logIn(page, 'nobody@example.com', DEMO_USER.password);
    await expect(page.getByTestId('login-error')).toHaveText('Email or password is incorrect.');

    await logIn(page, DEMO_USER.email.toUpperCase(), DEMO_USER.password); // email is case-insensitive
    await expect(page).toHaveURL(/\/account$/);
    await expect(accountLabel(page)).toHaveText('Hi, Asha');
  });

  test('stays signed in after a reload', async ({ page }) => {
    await signUp(page);
    await page.reload();
    await expect(accountLabel(page)).toHaveText('Hi, Asha');
  });

  test('signed-in checkout pre-fills details and saves the order to the history', async ({ page }) => {
    await signUp(page);
    await seedCart(page, [{ productId: 'cropped-rib-tee', size: 'M', quantity: 1 }]);
    await page.goto('/checkout');
    await expect(page.getByLabel('Full name', { exact: true })).toHaveValue(DEMO_USER.name);
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue(DEMO_USER.email);
    await expect(page.getByTestId('account-hint')).toContainText('This order will appear in your order history');

    await page.getByLabel('Address', { exact: true }).fill('12 MG Road');
    await page.getByLabel('City', { exact: true }).fill('Pune');
    await page.getByLabel('PIN code', { exact: true }).fill('411001');
    await page.getByRole('button', { name: 'Place demo order' }).click();
    const orderNumber = await page.getByTestId('order-number').textContent();

    await page.getByRole('link', { name: 'View my orders' }).click();
    const order = page.getByTestId('order-item');
    await expect(order).toHaveCount(1);
    await expect(order).toContainText(orderNumber!);
    await expect(order.getByTestId('order-total')).toHaveText('₹448');

    // The address is never stored, even for signed-in users.
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).not.toContain('MG Road');
  });

  test('delete account asks for confirmation, then removes it', async ({ page }) => {
    await signUp(page);
    await page.getByRole('button', { name: 'Delete account' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Hi, ${DEMO_USER.name}`);

    await page.getByRole('button', { name: 'Delete account' }).click();
    await page.getByRole('button', { name: 'Yes, delete my account' }).click();
    await expect(accountLabel(page)).toHaveText('Log in');
    expect(await page.evaluate((k) => localStorage.getItem(k), ACCOUNTS_KEY)).toBe('[]');

    await logIn(page, DEMO_USER.email, DEMO_USER.password);
    await expect(page.getByTestId('login-error')).toHaveText('Email or password is incorrect.');
  });

  test('login ignores an off-site return address (open-redirect guard)', async ({ page }) => {
    await signUp(page);
    await page.getByRole('button', { name: 'Log out' }).click();
    await logIn(page, DEMO_USER.email, DEMO_USER.password, '/account/login?next=https://evil.example');
    await expect(page).toHaveURL(/localhost:\d+\/account$/);
  });
});
