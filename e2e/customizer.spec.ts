import type { Page } from '@playwright/test';
import { cartCount, expect, test } from './helpers';

// Expected values are written out by hand (not imported from the app) so the test
// independently checks the PRD pricing table.
const BASE = 449; // Design Your Own Tee
const COLOURS = [
  { label: 'White', id: 'white', hex: '#f7f6f2', extra: 0 },
  { label: 'Black', id: 'black', hex: '#1f1f24', extra: 0 },
  { label: 'Heather grey', id: 'heather-grey', hex: '#9a9ca3', extra: 0 },
  { label: 'Navy', id: 'navy', hex: '#1f2f55', extra: 0 },
  { label: 'Sage green', id: 'sage-green', hex: '#9db59a', extra: 20 },
  { label: 'Coral', id: 'coral', hex: '#f27c6b', extra: 20 },
];
const SLEEVES = [
  { label: 'Half sleeve', id: 'half', extra: 0 },
  { label: 'Crop top', id: 'crop', extra: 0 },
  { label: 'Full sleeve', id: 'full', extra: 20 },
];
const DESIGNS = [
  { label: 'None', id: 'none', extra: 0 },
  { label: 'Ribbon bow', id: 'ribbon', extra: 30 },
  { label: 'Checkerboard', id: 'checkerboard', extra: 30 },
  { label: 'Cherries', id: 'cherries', extra: 30 },
  { label: 'Y2K sparkles', id: 'y2k-sparkles', extra: 50 },
  { label: 'Varsity 07', id: 'varsity', extra: 50 },
  { label: 'Butterfly', id: 'butterfly', extra: 50 },
];

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const preview = (page: Page) => page.getByTestId('garment-preview');
const price = (page: Page) => page.getByTestId('custom-price');
const option = (page: Page, group: string, label: string) =>
  page.getByRole('group', { name: group }).getByRole('radio', { name: new RegExp(`^${label}\\b`) });
const textInput = (page: Page) => page.getByLabel(/Custom text/);
const SHAPES = 'circle, rect, polygon, path, line, ellipse, text';

test.describe('T-shirt customizer (Design Your Own Tee)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/customize/design-your-own-tee');
  });

  test('starts as a plain white half-sleeve tee at ₹449', async ({ page }) => {
    await expect(price(page)).toHaveText(rupees(BASE));
    await expect(preview(page)).toHaveAttribute('data-colour', 'white');
    await expect(preview(page)).toHaveAttribute('data-sleeve', 'half');
    await expect(preview(page)).toHaveAttribute('data-design', 'none');
    await expect(preview(page).getByTestId('preview-text')).toHaveCount(0);
    await expect(page.getByTestId('text-counter')).toHaveText('0/20');
  });

  test('each colour changes the shirt fill and the price', async ({ page }) => {
    for (const c of COLOURS) {
      await option(page, 'Colour', c.label).check();
      await expect(preview(page)).toHaveAttribute('data-colour', c.id);
      await expect(preview(page).getByTestId('garment-body')).toHaveAttribute('fill', c.hex);
      await expect(price(page)).toHaveText(rupees(BASE + c.extra));
    }
  });

  test('each sleeve style changes the shape and the price', async ({ page }) => {
    const bodyHeight = async () => (await preview(page).getByTestId('garment-body').boundingBox())!.height;
    const heights: Record<string, number> = {};
    for (const s of SLEEVES) {
      await option(page, 'Sleeve style', s.label).check();
      await expect(preview(page)).toHaveAttribute('data-sleeve', s.id);
      await expect(preview(page).getByTestId(`sleeves-${s.id}`)).toBeVisible();
      await expect(price(page)).toHaveText(rupees(BASE + s.extra));
      heights[s.id] = await bodyHeight();
    }
    expect(heights.crop).toBeLessThan(heights.half * 0.8); // crop tops are visibly shorter
    expect(heights.full).toBeCloseTo(heights.half, 0);
  });

  test('each design changes the artwork and the price', async ({ page }) => {
    for (const d of DESIGNS) {
      await option(page, 'Design', d.label).check();
      await expect(preview(page)).toHaveAttribute('data-design', d.id);
      const shapes = preview(page).getByTestId(`design-${d.id}`).locator(SHAPES);
      if (d.id === 'none') await expect(shapes).toHaveCount(0);
      else expect(await shapes.count()).toBeGreaterThan(0);
      await expect(price(page)).toHaveText(rupees(BASE + d.extra));
    }
  });

  test('custom text shows on the shirt, updates the counter and adds ₹30', async ({ page }) => {
    await textInput(page).fill('HELLO');
    await expect(preview(page).getByTestId('preview-text')).toHaveText('HELLO');
    await expect(page.getByTestId('text-counter')).toHaveText('5/20');
    await expect(price(page)).toHaveText(rupees(BASE + 30));

    await textInput(page).fill('');
    await expect(preview(page).getByTestId('preview-text')).toHaveCount(0);
    await expect(price(page)).toHaveText(rupees(BASE));
  });

  test('spaces-only text counts as empty (+₹0)', async ({ page }) => {
    await textInput(page).fill('     ');
    await expect(page.getByTestId('text-counter')).toHaveText('5/20');
    await expect(preview(page).getByTestId('preview-text')).toHaveCount(0);
    await expect(price(page)).toHaveText(rupees(BASE));
  });

  test('long text always fits inside the shirt (regression: text was clipped)', async ({ page }) => {
    for (const text of ['Weekend mode', 'WWWWWWWWWWWWWWWWWWWW']) {
      await textInput(page).fill(text);
      const body = (await preview(page).getByTestId('garment-body').boundingBox())!;
      const label = (await preview(page).getByTestId('preview-text').boundingBox())!;
      expect(label.x).toBeGreaterThanOrEqual(body.x);
      expect(label.x + label.width).toBeLessThanOrEqual(body.x + body.width);
    }
  });

  test('typing beyond 20 characters is blocked', async ({ page }) => {
    await textInput(page).pressSequentially('abcdefghijklmnopqrstuvwxyz');
    await expect(textInput(page)).toHaveValue('abcdefghijklmnopqrst');
    await expect(page.getByTestId('text-counter')).toHaveText('20/20');
  });

  test('disallowed characters are removed with a hint', async ({ page }) => {
    const hint = page.getByText("That character isn't allowed");
    await textInput(page).pressSequentially('Hi@#<');
    await expect(textInput(page)).toHaveValue('Hi');
    await expect(hint).toBeVisible();

    // The hint clears as soon as a valid character is typed.
    await textInput(page).pressSequentially('you>!');
    await expect(textInput(page)).toHaveValue('Hiyou!');
    await expect(preview(page).getByTestId('preview-text')).toHaveText('Hiyou!');
    await expect(hint).toHaveCount(0);
  });

  test('PRD example: Coral + Full sleeve + Butterfly + "HELLO" = ₹569, then add to cart', async ({ page }) => {
    await option(page, 'Colour', 'Coral').check();
    await option(page, 'Sleeve style', 'Full sleeve').check();
    await option(page, 'Design', 'Butterfly').check();
    await textInput(page).fill('HELLO');

    await expect(price(page)).toHaveText('₹569');
    await expect(preview(page)).toHaveAttribute(
      'aria-label',
      'Preview: Design Your Own Tee: Coral · Full sleeve · Butterfly · "HELLO"',
    );

    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('alert')).toHaveText('Please choose a size.');
    await page.getByRole('radio', { name: 'L', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(cartCount(page)).toHaveText('1');

    await page.goto('/cart');
    const line = page.getByTestId('cart-line');
    await expect(line).toContainText('Size L · Customized: Coral · Full sleeve · Butterfly · "HELLO"');
    await expect(line.getByTestId('line-total')).toHaveText('₹569');
    await expect(page.getByTestId('shipping')).toHaveText('₹49');
    await expect(page.getByTestId('total')).toHaveText('₹618');
  });
});

test.describe('Customizing other products', () => {
  test('skirt style options (print layout, hem, waist) each change the preview and are free', async ({ page }) => {
    await page.goto('/customize/pleated-tennis-midi');
    await expect(price(page)).toHaveText('₹579');

    // Print layout only applies once there is a print.
    await expect(option(page, 'Print layout', 'Border print')).toBeDisabled();
    await option(page, 'Print pattern', 'Cherries').check();
    await expect(price(page)).toHaveText('₹609');

    const motifs = preview(page).getByTestId('design-cherries').locator(':scope > g');
    for (const [label, id, count] of [
      ['All-over large', 'large', 20],
      ['Border print', 'border', 7],
      ['All-over small', 'small', 36],
    ] as const) {
      await option(page, 'Print layout', label).check();
      await expect(preview(page)).toHaveAttribute('data-print-style', id);
      await expect(motifs).toHaveCount(count);
      await expect(price(page)).toHaveText('₹609');
    }

    const HEM_PARTS = ['hem-lace', 'hem-ruffle', 'hem-band'];
    for (const [label, id, part] of [
      ['Lace trim', 'lace', 'hem-lace'],
      ['Ruffle hem', 'ruffle', 'hem-ruffle'],
      ['Contrast band', 'band', 'hem-band'],
      ['Plain', 'plain', null],
    ] as const) {
      await option(page, 'Hem detail', label).check();
      await expect(preview(page)).toHaveAttribute('data-hem', id);
      for (const p of HEM_PARTS) await expect(preview(page).getByTestId(p)).toHaveCount(p === part ? 1 : 0);
      await expect(price(page)).toHaveText('₹609');
    }

    const waistband = preview(page).getByTestId('waistband');
    for (const [label, id, part, bandColour] of [
      ['Ribbon bow', 'bow', 'waist-bow', '#cfc5ee'],
      ['Belt & buckle', 'belt', 'waist-belt', '#cfc5ee'],
      ['Contrast waistband', 'contrast', null, '#2b2d42'], // inky navy on a light skirt
      ['Plain', 'plain', null, '#cfc5ee'],
    ] as const) {
      await option(page, 'Waist detail', label).check();
      await expect(preview(page)).toHaveAttribute('data-waist', id);
      await expect(preview(page).getByTestId('waist-bow')).toHaveCount(part === 'waist-bow' ? 1 : 0);
      await expect(preview(page).getByTestId('waist-belt')).toHaveCount(part === 'waist-belt' ? 1 : 0);
      await expect(waistband).toHaveAttribute('data-colour', bandColour);
      await expect(price(page)).toHaveText('₹609');
    }

    // Final look goes to the cart with every detail.
    await option(page, 'Print layout', 'Border print').check();
    await option(page, 'Hem detail', 'Ruffle hem').check();
    await option(page, 'Waist detail', 'Belt & buckle').check();
    await page.getByRole('radio', { name: 'S', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toContainText(
      'Customized: Lilac · Cherries border print · Ruffle hem · Belt & buckle',
    );
    await expect(page.getByTestId('line-total')).toHaveText('₹609');
  });

  test('a skirt has no sleeves or text, and prices ₹629 + ₹20 + ₹30 = ₹679', async ({ page }) => {
    await page.goto('/product/check-pleated-midi');
    await page.getByRole('link', { name: 'Customize this' }).click();
    await expect(page).toHaveURL(/\/customize\/check-pleated-midi$/);

    // No sleeves or text for skirts.
    await expect(page.getByRole('group', { name: 'Sleeve style' })).toHaveCount(0);
    await expect(textInput(page)).toHaveCount(0);

    // Starts as sold: original colour, no print.
    await expect(option(page, 'Colour', 'Original')).toBeChecked();
    await expect(preview(page).getByTestId('garment-body')).toHaveAttribute('fill', '#b9bcc6');
    await expect(price(page)).toHaveText('₹629');

    await option(page, 'Colour', 'Sage green').check();
    await expect(preview(page).getByTestId('garment-body')).toHaveAttribute('fill', '#9db59a');
    await expect(price(page)).toHaveText('₹649');

    await option(page, 'Print pattern', 'Checkerboard').check();
    expect(await preview(page).getByTestId('design-checkerboard').locator(SHAPES).count()).toBeGreaterThan(20); // all-over print
    await expect(price(page)).toHaveText('₹679');

    await page.getByRole('radio', { name: 'M', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toContainText('Customized: Sage green · Checkerboard print');
    await expect(page.getByTestId('line-total')).toHaveText('₹679');
  });

  test('most expensive tee (Varsity 07, fully loaded) stays at ₹649', async ({ page }) => {
    await page.goto('/customize/varsity-07-tee');
    await expect(price(page)).toHaveText('₹529');
    await option(page, 'Colour', 'Coral').check();
    await option(page, 'Sleeve style', 'Full sleeve').check();
    await option(page, 'Design', 'Butterfly').check();
    await textInput(page).fill('MAX');
    await expect(price(page)).toHaveText('₹649');
  });

  test('a customized item and the standard version are separate cart lines', async ({ page }) => {
    await page.goto('/product/satin-slip-midi');
    await page.getByRole('radio', { name: 'M', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.goto('/customize/satin-slip-midi');
    await option(page, 'Print pattern', 'Cherries').check();
    await page.getByRole('radio', { name: 'M', exact: true }).check();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toHaveCount(2);
    await expect(page.getByTestId('line-total')).toHaveText(['₹579', '₹609']);
  });
});
