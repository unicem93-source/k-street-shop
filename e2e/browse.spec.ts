import { cartCount, expect, test } from './helpers';

test.describe('Browsing, filtering and search', () => {
  test('shows all 12 products by default', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'All products' })).toBeVisible();
    await expect(page.getByTestId('product-card')).toHaveCount(12);
    await expect(page.getByTestId('result-count')).toHaveText('12 items');
  });

  test('filters by category, then by sub-style', async ({ page }) => {
    await page.goto('/shop');
    for (const { button, category } of [
      { button: 'T-shirts', category: 'tshirts' },
      { button: 'Midi skirts', category: 'skirts' },
    ]) {
      await page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: button }).click();
      await expect(page).toHaveURL(new RegExp(`category=${category}`));
      const cards = page.getByTestId('product-card');
      await expect(cards).toHaveCount(6);
      for (const card of await cards.all()) await expect(card).toHaveAttribute('data-category', category);
    }

    // Sub-style chips appear once a category is chosen.
    await page.getByRole('group', { name: 'Filter by style' }).getByRole('button', { name: 'Pleated' }).click();
    await expect(page).toHaveURL(/category=skirts&style=pleated/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Midi skirts: Pleated');
    await expect(page.getByTestId('product-card').locator('.product-name')).toHaveText([
      'Pleated Tennis Midi Skirt',
      'Check Pleated Midi Skirt',
    ]);

    await page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.getByTestId('product-card')).toHaveCount(12);
    await expect(page).toHaveURL(/\/shop$/);
  });

  test('sorts by price low→high and high→low', async ({ page }) => {
    await page.goto('/shop');
    const prices = () =>
      page.getByTestId('product-price').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-price'))));

    // Wait for the re-sorted list to render before reading it (avoids a race with React).
    await page.getByLabel('Sort by').selectOption('price-asc');
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(page.getByTestId('product-card').first()).toContainText('Cropped Rib Tee'); // ₹399
    const asc = await prices();
    expect(asc).toEqual([...asc].sort((a, b) => a - b));

    await page.getByLabel('Sort by').selectOption('price-desc');
    await expect(page).toHaveURL(/sort=price-desc/);
    await expect(page.getByTestId('product-price').first()).toHaveText('₹629');
    const desc = await prices();
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  test('filter + sort survive a reload (kept in the URL)', async ({ page }) => {
    await page.goto('/shop?category=skirts&sort=price-desc');
    await page.reload();
    await expect(page.getByTestId('product-price')).toHaveText(['₹629', '₹629', '₹579', '₹579', '₹579', '₹549']);
  });

  test('every price is within the PRD ceiling (≤ ₹650 basic, ≤ ₹699 fancy)', async ({ page }) => {
    await page.goto('/shop');
    const prices = await page.getByTestId('product-price').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-price'))));
    expect(Math.max(...prices)).toBeLessThanOrEqual(69900);
  });

  test('search finds products by name or style, and handles no results', async ({ page }) => {
    await page.goto('/shop?q=denim');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Results for “denim”');
    await expect(page.getByTestId('product-card').locator('.product-name')).toHaveText([
      'Button-Front Denim Midi',
      'Front-Slit Denim Midi',
    ]);

    await page.goto('/shop?q=baby tee');
    await expect(page.getByTestId('product-card')).toHaveCount(2); // in the "Crop & baby tees" style

    await page.goto('/shop?q=zzzz');
    await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
    await page.getByTestId('clear-search').click();
    await expect(page.getByTestId('product-card')).toHaveCount(12);
  });

  test('product page: details, size required, add to cart, Customize this', async ({ page }) => {
    await page.goto('/shop');
    await page.getByRole('link', { name: /Satin Slip Midi Skirt/ }).click();
    await expect(page).toHaveURL(/\/product\/satin-slip-midi$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Satin Slip Midi Skirt');
    await expect(page.getByTestId('product-detail-price')).toHaveText('₹579');
    await expect(page.getByText(/Knee-length midi/)).toBeVisible();

    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('alert')).toHaveText('Please choose a size.');
    await expect(cartCount(page)).toHaveText('0');

    await page.getByRole('radio', { name: 'S', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('add-status')).toContainText('Added Satin Slip Midi Skirt (size S)');
    await expect(cartCount(page)).toHaveText('1');

    await page.getByRole('link', { name: 'Customize this' }).click();
    await expect(page).toHaveURL(/\/customize\/satin-slip-midi$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Customize: Satin Slip Midi Skirt');
  });

  test('"Design Your Own Tee" card opens the customizer', async ({ page }) => {
    await page.goto('/shop');
    await page.getByRole('link', { name: /Design Your Own Tee/ }).click();
    await expect(page).toHaveURL(/\/customize\/design-your-own-tee$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Design your own tee');
  });

  test('every product is customizable: a tag on every card and "Customize this" on every product page', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByTestId('customizable-tag')).toHaveCount(12);
    const hrefs = await page.getByTestId('product-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('href')!));
    const productPages = hrefs.filter((h) => h.startsWith('/product/'));
    expect(productPages).toHaveLength(11); // + the blank tee, which opens the customizer directly

    for (const href of productPages) {
      await page.goto(href);
      await expect(page.getByTestId('make-it-yours')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Customize this' })).toHaveAttribute('href', href.replace('/product/', '/customize/'));
    }
  });

  test('unknown product ids and routes show a friendly 404 with a way back', async ({ page }) => {
    await page.goto('/product/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.goto('/customize/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

    await page.goto('/this/route/does/not/exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to the shop' }).click();
    await expect(page.getByTestId('product-card')).toHaveCount(12);
  });
});
