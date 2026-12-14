import type { Page } from '@playwright/test';
import { CART_KEY, cartCount, expect, seedCart, test } from './helpers';

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

async function fillValid(page: Page) {
  await field(page, 'Full name').fill('Asha Rao');
  await field(page, 'Email').fill('asha@example.com');
  await field(page, 'Address').fill('12 MG Road');
  await field(page, 'City').fill('Pune');
  await field(page, 'PIN code').fill('411001');
}

test.describe('Checkout', () => {
  test('with an empty cart shows a message instead of the form', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Place demo order' })).toHaveCount(0);
  });

  test.describe('with items', () => {
    test.beforeEach(async ({ page }) => {
      await seedCart(page, [{ productId: 'satin-slip-midi', size: 'M', quantity: 2 }]); // ₹1,158
      await page.goto('/checkout');
    });

    test('submitting an empty form shows every error and focuses the first field', async ({ page }) => {
      await expect(page.getByText('Demo order: no payment taken.')).toBeVisible();
      await expect(page.getByTestId('account-hint')).toContainText('Checking out as a guest');
      await page.getByRole('button', { name: 'Place demo order' }).click();

      await expect(page.getByTestId('error-summary')).toHaveText('Please fix 5 fields below.');
      await expect(page.getByTestId('error-name')).toHaveText('Please enter your full name.');
      await expect(page.getByTestId('error-email')).toHaveText('Please enter your email address.');
      await expect(page.getByTestId('error-address')).toHaveText('Please enter your address.');
      await expect(page.getByTestId('error-city')).toHaveText('Please enter your city.');
      await expect(page.getByTestId('error-pin')).toHaveText('Please enter your PIN code.');
      await expect(field(page, 'Full name')).toBeFocused();
      await expect(field(page, 'Full name')).toHaveAttribute('aria-invalid', 'true');
      await expect(page).toHaveURL(/\/checkout$/);
    });

    test('rejects badly formatted values and focuses the first invalid one', async ({ page }) => {
      await fillValid(page);
      await field(page, 'Email').fill('asha@example');
      await field(page, 'PIN code').fill('4110');
      await page.getByRole('button', { name: 'Place demo order' }).click();

      await expect(page.getByTestId('error-summary')).toHaveText('Please fix 2 fields below.');
      await expect(page.getByTestId('error-email')).toHaveText('Please enter a valid email, like name@example.com.');
      await expect(page.getByTestId('error-pin')).toHaveText('PIN code must be exactly 6 digits.');
      await expect(field(page, 'Email')).toBeFocused();
      await expect(page.getByTestId('error-name')).toHaveCount(0);
    });

    test('errors clear as soon as the field is fixed', async ({ page }) => {
      await page.getByRole('button', { name: 'Place demo order' }).click();
      await field(page, 'Full name').fill('A');
      await expect(page.getByTestId('error-name')).toHaveText('Name must be at least 2 characters.');
      await field(page, 'Full name').fill('Asha');
      await expect(page.getByTestId('error-name')).toHaveCount(0);
      await expect(page.getByTestId('error-summary')).toHaveText('Please fix 4 fields below.');
    });

    test('a guest order shows the confirmation, empties the cart and stores no personal data', async ({ page }) => {
      await fillValid(page);
      await page.getByRole('button', { name: 'Place demo order' }).click();

      await expect(page).toHaveURL(/\/order-confirmation$/);
      await expect(page.getByRole('heading', { name: 'Thank you, Asha Rao!' })).toBeVisible();
      await expect(page.getByTestId('order-number')).toHaveText(/^ORD-\d{6}$/);
      await expect(page.getByTestId('total')).toHaveText('₹1,158');
      await expect(cartCount(page)).toHaveText('0');

      const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
      expect(stored).not.toContain('Asha');
      expect(stored).not.toContain('MG Road');
      expect(await page.evaluate((k) => localStorage.getItem(k), CART_KEY)).toBe('{"version":1,"lines":[]}');

      await page.reload();
      await expect(page.getByRole('heading', { name: 'No recent order' })).toBeVisible();
    });

    test('placing an order never flashes the empty-cart screen', async ({ page }) => {
      await fillValid(page);
      // Record every page heading that appears, even for a single frame.
      await page.evaluate(() => {
        const seen: string[] = [];
        (window as unknown as { seenHeadings: string[] }).seenHeadings = seen;
        new MutationObserver(() => {
          for (const h of document.querySelectorAll('h1')) seen.push(h.textContent ?? '');
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
      });

      await page.getByRole('button', { name: 'Place demo order' }).click();
      await expect(page.getByRole('heading', { name: 'Thank you, Asha Rao!' })).toBeVisible();

      const seen = await page.evaluate(() => (window as unknown as { seenHeadings: string[] }).seenHeadings);
      expect(seen).not.toContain('Your cart is empty');
    });
  });
});
