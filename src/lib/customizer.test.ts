import { describe, expect, it } from 'vitest';
import { CUSTOM_TEE_ID, PRODUCTS, getProduct } from '../data/products';
import {
  BASIC_MAX_PRICE,
  COLOURS,
  DESIGNS,
  FANCY_MAX_PRICE,
  HEMS,
  PRINT_STYLES,
  SLEEVES,
  WAISTS,
  customPrice,
  defaultConfig,
  describeCustom,
  isCustomConfig,
  normalizeText,
  priceBreakdown,
  sanitizeTextInput,
  type CustomConfig,
} from './customizer';
import { rupees } from './money';

const blankTee = getProduct(CUSTOM_TEE_ID)!; // ₹449
const checkSkirt = getProduct('check-pleated-midi')!; // ₹629, fancy
const tee = (overrides: Partial<CustomConfig>): CustomConfig => ({ ...defaultConfig(blankTee), ...overrides });

describe('customPrice: T-shirts', () => {
  it('starts at the product price with default options', () => {
    expect(customPrice(blankTee, defaultConfig(blankTee))).toBe(rupees(449));
  });

  it('PRD example: Design Your Own Tee + Coral + Full sleeve + Butterfly + "HELLO" = ₹569', () => {
    const config = tee({ colour: 'coral', sleeve: 'full', design: 'butterfly', text: 'HELLO' });
    expect(customPrice(blankTee, config)).toBe(rupees(569));
  });

  it.each([
    ['half', 0],
    ['crop', 0],
    ['full', 20],
  ] as const)('sleeve %s adds ₹%i', (sleeve, extra) => {
    expect(customPrice(blankTee, tee({ sleeve }))).toBe(rupees(449 + extra));
  });

  it.each([
    ['white', 0],
    ['black', 0],
    ['heather-grey', 0],
    ['navy', 0],
    ['sage-green', 20],
    ['coral', 20],
  ] as const)('colour %s adds ₹%i', (colour, extra) => {
    expect(customPrice(blankTee, tee({ colour }))).toBe(rupees(449 + extra));
  });

  it.each([
    ['none', 0],
    ['ribbon', 30],
    ['checkerboard', 30],
    ['cherries', 30],
    ['y2k-sparkles', 50],
    ['varsity', 50],
    ['butterfly', 50],
  ] as const)('design %s adds ₹%i', (design, extra) => {
    expect(customPrice(blankTee, tee({ design }))).toBe(rupees(449 + extra));
  });

  it('adds ₹30 for custom text, but nothing for spaces only', () => {
    expect(customPrice(blankTee, tee({ text: 'Hi' }))).toBe(rupees(479));
    expect(customPrice(blankTee, tee({ text: '     ' }))).toBe(rupees(449));
  });
});

describe('customPrice: Midi skirts', () => {
  it('PRD example: Check Pleated Midi + Sage green + Checkerboard = ₹679', () => {
    expect(customPrice(checkSkirt, { colour: 'sage-green', design: 'checkerboard' })).toBe(rupees(679));
  });

  it('starts as sold: original colour, no print, plain hem and waist, no sleeve or text rows', () => {
    const config = defaultConfig(checkSkirt);
    expect(config).toEqual({ colour: 'original', design: 'none', hem: 'plain', waist: 'plain', printStyle: 'small' });
    expect(customPrice(checkSkirt, config)).toBe(rupees(629));
    expect(priceBreakdown(checkSkirt, config).map((l) => l.label)).toEqual([
      'Check Pleated Midi Skirt',
      'Colour: Grey check',
      'Print: None',
      'Hem: Plain',
      'Waist: Plain',
    ]);
  });

  it('the Lace-Trim Slip is sold with a lace hem and a ribbon bow', () => {
    expect(defaultConfig(getProduct('lace-trim-slip-midi')!)).toMatchObject({ hem: 'lace', waist: 'bow' });
  });

  it.each(HEMS.flatMap((h) => WAISTS.flatMap((w) => PRINT_STYLES.map((p) => [h.id, w.id, p.id] as const))))(
    'style options are free: hem %s + waist %s + layout %s adds ₹0',
    (hem, waist, printStyle) => {
      const config: CustomConfig = { ...defaultConfig(checkSkirt), design: 'cherries', hem, waist, printStyle };
      expect(customPrice(checkSkirt, config)).toBe(rupees(629 + 30));
    },
  );
});

describe('price ceilings (every product × every option combination)', () => {
  it('basic items never exceed ₹650 and fancy items never exceed ₹699', () => {
    let checked = 0;
    for (const product of PRODUCTS) {
      const limit = product.fancy ? FANCY_MAX_PRICE : BASIC_MAX_PRICE;
      const isTee = product.art.kind === 'tee';
      // Tees vary sleeve + text; skirts vary hem + waist + print layout.
      const extras: Partial<CustomConfig>[] = isTee
        ? SLEEVES.flatMap((s) => ['', 'HELLO'].map((text) => ({ sleeve: s.id, text })))
        : HEMS.flatMap((h) => WAISTS.flatMap((w) => PRINT_STYLES.map((p) => ({ hem: h.id, waist: w.id, printStyle: p.id }))));
      for (const colour of COLOURS)
        for (const design of DESIGNS)
          for (const extra of extras) {
            const config: CustomConfig = { colour: colour.id, design: design.id, ...extra };
            expect(customPrice(product, config), `${product.id} ${JSON.stringify(config)}`).toBeLessThanOrEqual(limit);
            checked++;
          }
    }
    expect(checked).toBeGreaterThan(10000);
  });

  it('the most expensive combinations are exactly ₹649 (basic tee) and ₹699 (fancy skirt)', () => {
    const varsity = getProduct('varsity-07-tee')!;
    expect(customPrice(varsity, { colour: 'coral', design: 'butterfly', sleeve: 'full', text: 'MAX' })).toBe(rupees(649));
    expect(customPrice(checkSkirt, { colour: 'coral', design: 'butterfly' })).toBe(rupees(699));
  });
});

describe('describeCustom', () => {
  it('summarises tees and skirts', () => {
    expect(describeCustom(blankTee, tee({ colour: 'coral', sleeve: 'full', design: 'butterfly', text: 'HELLO' }))).toBe(
      'Coral · Full sleeve · Butterfly · "HELLO"',
    );
    expect(describeCustom(checkSkirt, { colour: 'original', design: 'cherries' })).toBe('Grey check · Cherries print');
  });

  it('mentions skirt style options only when they differ from plain / small', () => {
    const base = defaultConfig(checkSkirt);
    expect(describeCustom(checkSkirt, { ...base, design: 'cherries' })).toBe('Grey check · Cherries print');
    expect(
      describeCustom(checkSkirt, { ...base, colour: 'navy', design: 'cherries', printStyle: 'border', hem: 'ruffle', waist: 'belt' }),
    ).toBe('Navy · Cherries border print · Ruffle hem · Belt & buckle');
    expect(describeCustom(checkSkirt, { ...base, design: 'butterfly', printStyle: 'large' })).toBe('Grey check · Butterfly large print');
    // A print layout without a print is not mentioned.
    expect(describeCustom(checkSkirt, { ...base, printStyle: 'large', hem: 'lace' })).toBe('Grey check · Lace trim');
  });
});

describe('custom text rules', () => {
  it('blocks typing past 20 characters', () => {
    expect(sanitizeTextInput('abcdefghijklmnopqrstuvwxyz')).toBe('abcdefghijklmnopqrst');
  });

  it("removes characters outside letters, digits, spaces and . , ! ? ' - &", () => {
    expect(sanitizeTextInput("Hi, it's me & you!?")).toBe("Hi, it's me & you!?");
    // Both spaces around the emoji survive; only the disallowed characters go.
    expect(sanitizeTextInput('<b>hi</b> 😀 @#$%')).toBe('bhib  ');
    expect(sanitizeTextInput('Café')).toBe('Caf');
  });

  it('keeps inner spaces while typing, trims only for pricing/saving', () => {
    expect(sanitizeTextInput('  two words ')).toBe('  two words ');
    expect(normalizeText('  two words ')).toBe('two words');
  });
});

describe('isCustomConfig', () => {
  it('accepts valid configs and rejects tampered ones', () => {
    expect(isCustomConfig(blankTee, tee({ text: 'Hello' }))).toBe(true);
    expect(isCustomConfig(checkSkirt, { colour: 'navy', design: 'ribbon' })).toBe(true);

    expect(isCustomConfig(blankTee, tee({ colour: 'gold' as never }))).toBe(false);
    expect(isCustomConfig(blankTee, tee({ colour: 'original' }))).toBe(false); // blank tee has no "original"
    expect(isCustomConfig(blankTee, tee({ text: ' untrimmed ' }))).toBe(false);
    expect(isCustomConfig(blankTee, tee({ text: 'x'.repeat(21) }))).toBe(false);
    expect(isCustomConfig(blankTee, tee({ text: '<script>' }))).toBe(false);
    expect(isCustomConfig(checkSkirt, { colour: 'navy', design: 'none', sleeve: 'full' })).toBe(false); // skirts have no sleeves
    expect(isCustomConfig(checkSkirt, { colour: 'navy', design: 'none', text: 'Hi' })).toBe(false); // or text
    expect(isCustomConfig(blankTee, null)).toBe(false);
  });

  it('checks skirt style options, and keeps older saved skirts valid', () => {
    const skirt = defaultConfig(checkSkirt);
    expect(isCustomConfig(checkSkirt, { ...skirt, hem: 'ruffle', waist: 'belt', printStyle: 'border' })).toBe(true);
    // Saved before hem / waist / layout existed: still valid, shown "as sold".
    expect(isCustomConfig(checkSkirt, { colour: 'navy', design: 'ribbon' })).toBe(true);

    expect(isCustomConfig(checkSkirt, { ...skirt, hem: 'feathers' })).toBe(false);
    expect(isCustomConfig(checkSkirt, { ...skirt, waist: 'chain' })).toBe(false);
    expect(isCustomConfig(checkSkirt, { ...skirt, printStyle: 'huge' })).toBe(false);
    expect(isCustomConfig(blankTee, tee({ hem: 'lace' }))).toBe(false); // tees have no hem options
  });
});
