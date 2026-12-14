import type { Page } from '@playwright/test';
import { cartCount, expect, seedCart, test } from './helpers';

// Runs in the "mobile" project: 375 × 667 touch screen (see playwright.config.ts).

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, 'page should not scroll sideways').toBeLessThanOrEqual(clientWidth);
}

test.describe('Mobile view (375px)', () => {
  test('no page scrolls sideways', async ({ page }) => {
    await seedCart(page, [
      { productId: 'cropped-rib-tee', size: 'M', quantity: 2 },
      {
        productId: 'design-your-own-tee',
        size: 'XL',
        quantity: 1,
        custom: { colour: 'navy', sleeve: 'full', design: 'varsity', text: 'Twenty chars exactly' },
      },
    ]);
    for (const path of [
      '/',
      '/shop?category=skirts',
      '/product/lace-trim-slip-midi',
      '/customize',
      '/customize/check-pleated-midi',
      '/cart',
      '/checkout',
      '/account/signup',
      '/nope',
    ]) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  });

  test('bottom tab bar is visible with Home, Shop, Customize and Log in', async ({ page }) => {
    await page.goto('/');
    const tabs = page.getByRole('navigation', { name: 'Quick links' });
    await expect(tabs.getByRole('link')).toHaveText(['Home', 'Shop', 'Customize', 'Log in']);
    await tabs.getByRole('link', { name: 'Customize' }).tap();
    await expect(page).toHaveURL(/\/customize$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Customize studio');
    await expect(cartCount(page)).toBeVisible();
  });

  test('the host\'s "Powered by Netlify" badge never covers a tab', async ({ page }) => {
    await page.goto('/');
    const tabs = page.getByRole('navigation', { name: 'Quick links' }).getByRole('link');
    const navHeight = async () => (await page.getByRole('navigation', { name: 'Quick links' }).boundingBox())!.height;
    const normalHeight = await navHeight();

    // Same frame id, size and position as the badge Netlify injects on free-plan sites.
    await page.evaluate(() => {
      const badge = document.createElement('iframe');
      badge.id = 'nl-badge-frame';
      badge.style.cssText = 'position:fixed;bottom:0;right:0;width:197px;height:64px;border:0;z-index:2147483645;background:#123';
      document.body.append(badge);
    });
    await expect.poll(navHeight).toBeGreaterThan(normalHeight + 60);

    // The element at the centre of every tab is the tab itself, not the badge.
    for (const tab of await tabs.all()) {
      const box = (await tab.boundingBox())!;
      const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.textContent, [
        box.x + box.width / 2,
        box.y + box.height / 2,
      ]);
      expect(hit).toBe(await tab.textContent());
    }

    // Badge switched off or dismissed → the extra space goes away.
    await page.evaluate(() => document.getElementById('nl-badge-frame')!.remove());
    await expect.poll(navHeight).toBeCloseTo(normalHeight, 0);
  });

  test('product page keeps Add to cart and Customize on screen (sticky bar above the tabs)', async ({ page }) => {
    await page.goto('/product/pleated-tennis-midi');
    const bar = page.getByTestId('product-actions');
    const box = (await bar.boundingBox())!;
    expect(box.y).toBeGreaterThan(0);
    expect(box.y + box.height).toBeLessThanOrEqual(667 - 58); // above the bottom tab bar, without scrolling
    await bar.getByRole('link', { name: 'Customize' }).tap();
    await expect(page).toHaveURL(/\/customize\/pleated-tennis-midi$/);
    await expect(page.getByRole('group', { name: 'Waist detail' })).toBeVisible();
  });

  test('☰ menu opens with categories, navigates, and closes', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).tap();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('heading', { name: 'Midi skirts' })).toBeVisible();

    await menu.getByRole('link', { name: 'Satin & slip' }).tap();
    await expect(page).toHaveURL(/category=skirts&style=satin/);
    await expect(menu).toBeHidden();
    await expect(page.getByTestId('product-card')).toHaveCount(2);

    // Escape closes it too (native <dialog> behaviour).
    await page.getByRole('button', { name: 'Open menu' }).tap();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('search from the ☰ menu', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).tap();
    const search = page.getByRole('dialog', { name: 'Menu' }).getByLabel('Search products');
    await search.fill('ribbon');
    await search.press('Enter');
    await expect(page).toHaveURL(/q=ribbon/);
    await expect(page.getByTestId('product-card')).toHaveCount(1);
  });

  test('product grid shows two columns', async ({ page }) => {
    await page.goto('/shop');
    const [first, second, third] = await Promise.all(
      [0, 1, 2].map((i) => page.getByTestId('product-card').nth(i).boundingBox()),
    );
    expect(Math.abs(first!.y - second!.y)).toBeLessThan(2);
    expect(second!.x).toBeGreaterThan(first!.x);
    expect(third!.y).toBeGreaterThan(first!.y);
  });

  test('customizer preview stays on screen while scrolling the options', async ({ page }) => {
    await page.goto('/customize/design-your-own-tee');
    await page.getByRole('radio', { name: 'XL', exact: true }).scrollIntoViewIfNeeded();
    const box = await page.getByTestId('garment-preview').boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeLessThan(667 / 2);
  });

  test('controls are large enough to tap (≥ 44px)', async ({ page }) => {
    await seedCart(page, [{ productId: 'ringer-boxy-tee', size: 'M', quantity: 2 }]);
    await page.goto('/cart');
    for (const name of ['Decrease quantity of Ringer Boxy Tee', 'Increase quantity of Ringer Boxy Tee', 'Open menu']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  });

  test('full journey with taps: customize → cart → checkout → confirmation', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Quick links' }).getByRole('link', { name: 'Customize' }).tap();
    await page.getByTestId('studio-feature').tap();
    await page.getByRole('radio', { name: /^Sage green/ }).tap();
    await page.getByRole('radio', { name: /^Y2K sparkles/ }).tap();
    await expect(page.getByTestId('custom-price')).toHaveText('₹519'); // 449 + 20 + 50
    await page.getByRole('radio', { name: 'S', exact: true }).tap();
    await page.getByRole('button', { name: 'Add to cart' }).tap();
    await expect(cartCount(page)).toHaveText('1');

    await page.getByRole('link', { name: /^Cart, / }).tap();
    await expect(page.getByTestId('total')).toHaveText('₹568'); // 519 + 49 shipping
    await page.getByRole('link', { name: 'Go to checkout' }).tap();

    await page.getByLabel('Full name', { exact: true }).fill('Ravi K');
    await page.getByLabel('Email', { exact: true }).fill('ravi@example.com');
    await page.getByLabel('Address', { exact: true }).fill('4 Park Street');
    await page.getByLabel('City', { exact: true }).fill('Kolkata');
    await page.getByLabel('PIN code', { exact: true }).fill('700016');
    await page.getByRole('button', { name: 'Place demo order' }).tap();

    await expect(page.getByRole('heading', { name: 'Thank you, Ravi K!' })).toBeVisible();
    await expect(cartCount(page)).toHaveText('0');
  });
});
