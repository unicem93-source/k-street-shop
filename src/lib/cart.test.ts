import { describe, expect, it } from 'vitest';
import { CUSTOM_TEE_ID } from '../data/products';
import {
  addItem,
  cartTotals,
  lineKey,
  parseStoredCart,
  removeLine,
  serializeCart,
  setQuantity,
  shippingFor,
  type CartLine,
} from './cart';
import { rupees } from './money';

const ribTee = { productId: 'cropped-rib-tee', size: 'M' } as const; // ₹399
const denimMidi = { productId: 'denim-button-midi', size: 'S' } as const; // ₹549
const oversized = { productId: 'everyday-oversized-tee', size: 'M' } as const; // ₹449
const customTee = (text: string) =>
  ({
    productId: CUSTOM_TEE_ID,
    size: 'L',
    custom: { colour: 'white', design: 'none', sleeve: 'half', text },
  }) as const;

describe('shipping', () => {
  it('is ₹0 for an empty cart', () => {
    expect(shippingFor(0)).toBe(0);
  });

  it('charges ₹49 just below the threshold (₹998)', () => {
    expect(shippingFor(rupees(998))).toBe(rupees(49));
  });

  it('is free at exactly ₹999 and above', () => {
    expect(shippingFor(rupees(999))).toBe(0);
    expect(shippingFor(rupees(5000))).toBe(0);
  });
});

describe('cartTotals', () => {
  it('returns zeros for an empty cart', () => {
    expect(cartTotals([])).toEqual({ itemCount: 0, subtotal: 0, shipping: 0, total: 0 });
  });

  it('adds ₹49 shipping under ₹999', () => {
    expect(cartTotals([{ ...ribTee, quantity: 1 }])).toEqual({
      itemCount: 1,
      subtotal: rupees(399),
      shipping: rupees(49),
      total: rupees(448),
    });
  });

  it('still charges shipping at ₹998 (₹449 + ₹549)', () => {
    const lines: CartLine[] = [
      { ...oversized, quantity: 1 },
      { ...denimMidi, quantity: 1 },
    ];
    expect(cartTotals(lines)).toMatchObject({ subtotal: rupees(998), shipping: rupees(49), total: rupees(1047) });
  });

  it('multiplies unit price by quantity and counts total quantity for the badge', () => {
    const lines: CartLine[] = [
      { ...ribTee, quantity: 2 },
      { ...denimMidi, quantity: 1 },
    ];
    expect(cartTotals(lines)).toEqual({
      itemCount: 3,
      subtotal: rupees(399 * 2 + 549),
      shipping: 0,
      total: rupees(1347),
    });
  });

  it('prices customized tees and skirts with the customizer rules', () => {
    const lines: CartLine[] = [
      {
        productId: CUSTOM_TEE_ID,
        size: 'M',
        quantity: 1,
        custom: { colour: 'coral', sleeve: 'full', design: 'butterfly', text: 'HELLO' },
      }, // ₹569
      { productId: 'check-pleated-midi', size: 'S', quantity: 1, custom: { colour: 'sage-green', design: 'checkerboard' } }, // ₹679
    ];
    expect(cartTotals(lines)).toMatchObject({ subtotal: rupees(1248), shipping: 0, total: rupees(1248) });
  });
});

describe('addItem (merging)', () => {
  it('merges identical items into one line', () => {
    let { lines } = addItem([], ribTee);
    ({ lines } = addItem(lines, ribTee));
    expect(lines).toEqual([{ ...ribTee, quantity: 2 }]);
  });

  it('keeps different sizes as separate lines', () => {
    let { lines } = addItem([], ribTee);
    ({ lines } = addItem(lines, { ...ribTee, size: 'L' }));
    expect(lines).toHaveLength(2);
  });

  it('keeps a customized item separate from the standard version', () => {
    let { lines } = addItem([], denimMidi);
    ({ lines } = addItem(lines, { ...denimMidi, custom: { colour: 'original', design: 'none' } }));
    expect(lines).toHaveLength(2);
  });

  it('keeps skirts with different hem / waist details as separate lines', () => {
    const custom = { colour: 'original', design: 'cherries', hem: 'plain', waist: 'plain', printStyle: 'small' } as const;
    let { lines } = addItem([], { ...denimMidi, custom });
    ({ lines } = addItem(lines, { ...denimMidi, custom: { ...custom, hem: 'ruffle' } }));
    ({ lines } = addItem(lines, { ...denimMidi, custom: { ...custom, waist: 'belt' } }));
    ({ lines } = addItem(lines, { ...denimMidi, custom }));
    expect(lines.map((l) => l.quantity)).toEqual([2, 1, 1]);
  });

  it('treats custom text as case-sensitive', () => {
    let { lines } = addItem([], customTee('Hello'));
    ({ lines } = addItem(lines, customTee('hello')));
    ({ lines } = addItem(lines, customTee('Hello')));
    expect(lines).toHaveLength(2);
    expect(lines.map((l) => l.quantity)).toEqual([2, 1]);
  });

  it('trims custom text before merging and saving', () => {
    let { lines } = addItem([], customTee('  Hi  '));
    ({ lines } = addItem(lines, customTee('Hi')));
    expect(lines).toHaveLength(1);
    expect(lines[0].custom?.text).toBe('Hi');
    expect(lines[0].quantity).toBe(2);
  });

  it('caps quantity at 10 and reports it', () => {
    const result = addItem([{ ...ribTee, quantity: 10 }], ribTee);
    expect(result.lines[0].quantity).toBe(10);
    expect(result.capped).toBe(true);
  });

  it('does not mutate the original array', () => {
    const start: CartLine[] = [];
    addItem(start, ribTee);
    expect(start).toEqual([]);
  });
});

describe('setQuantity / removeLine', () => {
  const lines: CartLine[] = [{ ...ribTee, quantity: 3 }, { ...denimMidi, quantity: 1 }];
  const key = lineKey(lines[0]);

  it('clamps quantity between 1 and 10', () => {
    expect(setQuantity(lines, key, 0)[0].quantity).toBe(1);
    expect(setQuantity(lines, key, 11)[0].quantity).toBe(10);
    expect(setQuantity(lines, key, 5)[0].quantity).toBe(5);
  });

  it('removes only the chosen line', () => {
    expect(removeLine(lines, key)).toEqual([{ ...denimMidi, quantity: 1 }]);
  });
});

describe('parseStoredCart', () => {
  const valid: CartLine[] = [
    { ...ribTee, quantity: 2 },
    { ...customTee('Hey'), quantity: 1 },
    { ...denimMidi, quantity: 1, custom: { colour: 'navy', design: 'cherries' } },
  ];

  it('round-trips a valid cart', () => {
    expect(parseStoredCart(serializeCart(valid))).toEqual(valid);
  });

  it.each([
    ['missing', null],
    ['empty string', ''],
    ['not JSON', '{oops'],
    ['wrong shape', '[1,2,3]'],
    ['wrong version', JSON.stringify({ version: 2, lines: [] })],
    ['an unknown product', serializeCart([{ productId: 'nope', size: 'M', quantity: 1 }])],
    ['a bad size', serializeCart([{ ...ribTee, size: 'XXXL' as never, quantity: 1 }])],
    ['quantity 0', serializeCart([{ ...ribTee, quantity: 0 }])],
    ['quantity 11', serializeCart([{ ...ribTee, quantity: 11 }])],
    ['a fractional quantity', serializeCart([{ ...ribTee, quantity: 1.5 }])],
    ['a blank custom tee without options', serializeCart([{ productId: CUSTOM_TEE_ID, size: 'M', quantity: 1 }])],
    ['an invalid colour', serializeCart([{ ...denimMidi, quantity: 1, custom: { colour: 'gold' as never, design: 'none' } }])],
    ['a skirt with sleeves', serializeCart([{ ...denimMidi, quantity: 1, custom: { colour: 'navy', design: 'none', sleeve: 'full' } }])],
  ])('returns an empty cart when data has %s', (_label, raw) => {
    expect(parseStoredCart(raw)).toEqual([]);
  });
});
