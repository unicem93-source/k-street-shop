import { test as base, expect, type Page } from '@playwright/test';

/**
 * Our own `test`: identical to Playwright's, plus an automatic check that the page
 * never throws an uncaught error. Without it, a crash only shows up as "element not found".
 */
export const test = base.extend<{ failOnPageError: void }>({
  failOnPageError: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors, 'uncaught errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const CART_KEY = 'shop-cart-v1';
export const ACCOUNTS_KEY = 'shop-accounts-v1';

/** Puts a cart straight into localStorage, so tests don't have to click through the shop. */
export async function seedCart(page: Page, lines: unknown[]) {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => window.localStorage.setItem(key, value),
    [CART_KEY, JSON.stringify({ version: 1, lines })] as const,
  );
}

/** Opens a product page, picks a size and adds it to the cart. */
export async function addProduct(page: Page, productId: string, size = 'M') {
  await page.goto(`/product/${productId}`);
  await page.getByRole('radio', { name: size, exact: true }).check();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('add-status')).toContainText('Added');
}

export const cartCount = (page: Page) => page.getByTestId('cart-count');

export const DEMO_USER = { name: 'Asha Rao', email: 'asha@example.com', password: 'kpop2027' };

/**
 * Creates a demo account through the real sign-up form (which also signs in).
 * Waits for the redirect: password hashing is async, so acting too early would race it.
 */
export async function signUp(page: Page, user = DEMO_USER, { expectSuccess = true } = {}) {
  await page.goto('/account/signup');
  await page.getByLabel('Name', { exact: true }).fill(user.name);
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByLabel('Confirm password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  if (expectSuccess) await expect(page).toHaveURL(/\/account$/);
}
