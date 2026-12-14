import { expect, test } from './helpers';

test.describe('Desktop navigation', () => {
  test('category dropdown opens, links to a sub-style, and closes after navigating', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const skirtsButton = nav.getByRole('button', { name: 'Midi skirts' });

    await expect(skirtsButton).toHaveAttribute('aria-expanded', 'false');
    await skirtsButton.click();
    await expect(skirtsButton).toHaveAttribute('aria-expanded', 'true');
    const menu = page.locator('#menu-skirts');
    await expect(menu.getByRole('link')).toHaveText(['All midi skirts', 'Pleated', 'Denim', 'Satin & slip']);

    await menu.getByRole('link', { name: 'Denim' }).click();
    await expect(page).toHaveURL(/\/shop\?category=skirts&style=denim$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Midi skirts: Denim');
    await expect(menu).toHaveCount(0);
  });

  test('dropdown closes with Escape and with an outside click; only one is open at a time', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('button', { name: 'T-shirts' }).click();
    await expect(page.locator('#menu-tshirts')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu-tshirts')).toHaveCount(0);

    await nav.getByRole('button', { name: 'T-shirts' }).click();
    await nav.getByRole('button', { name: 'Midi skirts' }).click();
    await expect(page.locator('#menu-tshirts')).toHaveCount(0);
    await expect(page.locator('#menu-skirts')).toBeVisible();

    await page.getByRole('heading', { level: 1 }).click();
    await expect(page.locator('#menu-skirts')).toHaveCount(0);
  });

  test('"Design your own" in the T-shirts menu opens the customizer', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'T-shirts' }).click();
    await page.locator('#menu-tshirts').getByRole('link', { name: 'Design your own' }).click();
    await expect(page).toHaveURL(/\/customize\/design-your-own-tee$/);
  });

  test('"Customize" opens the studio, which lists every product', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Customize' }).click();
    await expect(page).toHaveURL(/\/customize$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Customize studio');
    await expect(page.getByTestId('studio-card')).toHaveCount(11);

    await page.getByTestId('studio-card').filter({ hasText: 'Front-Slit Denim Midi' }).click();
    await expect(page).toHaveURL(/\/customize\/front-slit-denim-midi$/);
    await expect(page.getByRole('group', { name: 'Hem detail' })).toBeVisible();

    await page.getByRole('link', { name: 'Customize something else' }).click();
    await page.getByTestId('studio-feature').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Design your own tee');
  });

  test('header search shows results', async ({ page }) => {
    await page.goto('/');
    const search = page.getByRole('search').getByLabel('Search products');
    await search.fill('pleated');
    await search.press('Enter');
    await expect(page).toHaveURL(/\/shop\?q=pleated$/);
    await expect(page.getByTestId('product-card')).toHaveCount(2);
  });

  test('home page has categories, new arrivals and a customizer promo', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Shop by category' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'New arrivals' })).toBeVisible();
    await expect(page.locator('.product-row').getByTestId('product-card')).toHaveCount(4);
    await page.getByRole('link', { name: /Design a tee from ₹449/ }).click();
    await expect(page).toHaveURL(/\/customize\/design-your-own-tee$/);
  });
});
