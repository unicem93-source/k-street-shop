import { CART_KEY, addProduct, cartCount, expect, seedCart, test } from './helpers';

const ribTee = (quantity: number, size = 'M') => ({ productId: 'cropped-rib-tee', size, quantity }); // ₹399
const customTee = (text: string) => ({
  productId: 'design-your-own-tee',
  size: 'M',
  quantity: 1,
  custom: { colour: 'white', sleeve: 'half', design: 'none', text },
});

test.describe('Cart totals', () => {
  test('quantity changes update line total, subtotal, shipping and total', async ({ page }) => {
    await addProduct(page, 'cropped-rib-tee');
    await page.goto('/cart');
    const line = page.getByTestId('cart-line');
    const plus = page.getByRole('button', { name: 'Increase quantity of Cropped Rib Tee' });

    // 1 × ₹399: under ₹999 → ₹49 shipping
    await expect(page.getByTestId('subtotal')).toHaveText('₹399');
    await expect(page.getByTestId('shipping')).toHaveText('₹49');
    await expect(page.getByTestId('total')).toHaveText('₹448');
    await expect(page.getByTestId('shipping-nudge')).toHaveText('Add ₹600 more for free shipping.');

    // 2 × ₹399 = ₹798
    await plus.click();
    await expect(line.getByTestId('line-qty')).toHaveText('2');
    await expect(line.getByTestId('line-total')).toHaveText('₹798');
    await expect(page.getByTestId('total')).toHaveText('₹847');
    await expect(cartCount(page)).toHaveText('2');

    // 3 × ₹399 = ₹1,197: free shipping
    await plus.click();
    await expect(page.getByTestId('subtotal')).toHaveText('₹1,197');
    await expect(page.getByTestId('shipping')).toHaveText('Free');
    await expect(page.getByTestId('total')).toHaveText('₹1,197');
    await expect(page.getByTestId('shipping-nudge')).toHaveCount(0);
  });

  test('₹998 (₹449 + ₹549) still pays ₹49 shipping', async ({ page }) => {
    await seedCart(page, [
      { productId: 'everyday-oversized-tee', size: 'M', quantity: 1 },
      { productId: 'denim-button-midi', size: 'S', quantity: 1 },
    ]);
    await page.goto('/cart');
    await expect(page.getByTestId('subtotal')).toHaveText('₹998');
    await expect(page.getByTestId('shipping')).toHaveText('₹49');
    await expect(page.getByTestId('total')).toHaveText('₹1,047');
    await expect(page.getByTestId('shipping-nudge')).toHaveText('Add ₹1 more for free shipping.');
  });

  test('"−" is disabled at 1 and "+" is disabled at 10', async ({ page }) => {
    await seedCart(page, [ribTee(1)]);
    await page.goto('/cart');
    const minus = page.getByRole('button', { name: 'Decrease quantity of Cropped Rib Tee' });
    const plus = page.getByRole('button', { name: 'Increase quantity of Cropped Rib Tee' });

    await expect(minus).toBeDisabled();
    for (let i = 0; i < 9; i++) await plus.click();
    await expect(page.getByTestId('line-qty')).toHaveText('10');
    await expect(plus).toBeDisabled();
    await expect(minus).toBeEnabled();
    await expect(page.getByTestId('total')).toHaveText('₹3,990');
  });

  test('adding an item already at 10 keeps it at 10 and says so', async ({ page }) => {
    await seedCart(page, [ribTee(10)]);
    await page.goto('/product/cropped-rib-tee');
    await page.getByRole('radio', { name: 'M', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('add-status')).toContainText('maximum of 10');
    await expect(cartCount(page)).toHaveText('10');
  });

  test('remove deletes the line and updates totals; empty cart shows a message', async ({ page }) => {
    await seedCart(page, [ribTee(2), { productId: 'pleated-tennis-midi', size: 'S', quantity: 1 }]);
    await page.goto('/cart');
    await expect(cartCount(page)).toHaveText('3');
    await expect(page.getByTestId('total')).toHaveText('₹1,377'); // 798 + 579, free shipping

    await page.getByRole('button', { name: 'Remove Pleated Tennis Midi Skirt' }).click();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await expect(page.getByTestId('total')).toHaveText('₹847'); // 798 + 49
    await expect(cartCount(page)).toHaveText('2');

    await page.getByRole('button', { name: 'Remove Cropped Rib Tee' }).click();
    await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
    await expect(cartCount(page)).toHaveText('0');
  });

  test('merges identical items, keeps different sizes separate; badge = total quantity', async ({ page }) => {
    await addProduct(page, 'ringer-boxy-tee', 'M');
    await addProduct(page, 'ringer-boxy-tee', 'M');
    await addProduct(page, 'ringer-boxy-tee', 'L');
    await expect(cartCount(page)).toHaveText('3');
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toHaveCount(2);
    await expect(page.getByTestId('line-qty')).toHaveText(['2', '1']);
  });

  test('custom text is case-sensitive when merging ("Hello" ≠ "hello")', async ({ page }) => {
    for (const text of ['Hello', 'hello', 'Hello']) {
      await page.goto('/customize/design-your-own-tee');
      await page.getByLabel(/Custom text/).fill(text);
      await page.getByRole('radio', { name: 'M', exact: true }).check();
      await page.getByRole('button', { name: 'Add to cart' }).click();
      await expect(page.getByTestId('add-status')).toContainText('Added');
    }
    await page.goto('/cart');
    const lines = page.getByTestId('cart-line');
    await expect(lines).toHaveCount(2);
    await expect(lines.nth(0)).toContainText('"Hello"');
    await expect(lines.nth(0).getByTestId('line-qty')).toHaveText('2');
    await expect(lines.nth(1)).toContainText('"hello"');
    await expect(cartCount(page)).toHaveText('3');
  });

  test('cart survives a page reload', async ({ page }) => {
    await addProduct(page, 'satin-slip-midi', 'XS');
    await page.reload();
    await expect(cartCount(page)).toHaveText('1');
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toContainText('Satin Slip Midi Skirt');
  });

  for (const [label, raw] of [
    ['broken JSON', '{oops'],
    ['an unknown product', JSON.stringify({ version: 1, lines: [{ productId: 'nope', size: 'M', quantity: 1 }] })],
    ['a bad quantity', JSON.stringify({ version: 1, lines: [ribTee(99)] })],
    ['an invalid custom text', JSON.stringify({ version: 1, lines: [customTee('<script>')] })],
  ]) {
    // "Without crashing" is enforced by the failOnPageError fixture in helpers.ts.
    test(`resets to an empty cart without crashing when storage holds ${label}`, async ({ page }) => {
      await page.goto('/');
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CART_KEY, raw]);
      await page.goto('/cart');
      await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
      await expect(cartCount(page)).toHaveText('0');
      expect(await page.evaluate((k) => localStorage.getItem(k), CART_KEY)).toBe('{"version":1,"lines":[]}');
    });
  }
});
