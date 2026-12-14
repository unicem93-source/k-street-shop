import { describe, expect, it } from 'vitest';
import { EMPTY_CHECKOUT, makeOrderNumber, validateCheckout } from './checkout';

const valid = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  address: '12 MG Road',
  city: 'Pune',
  pin: '411001',
};

describe('validateCheckout', () => {
  it('accepts a complete, valid form', () => {
    expect(validateCheckout(valid)).toEqual({});
  });

  it('flags every field when the form is empty', () => {
    expect(Object.keys(validateCheckout(EMPTY_CHECKOUT))).toEqual(['name', 'email', 'address', 'city', 'pin']);
  });

  it('treats whitespace-only input as empty', () => {
    expect(validateCheckout({ ...valid, city: '   ' })).toHaveProperty('city');
  });

  it.each(['asha', 'asha@', 'asha@example', 'a sha@example.com', '@example.com'])('rejects email %s', (email) => {
    expect(validateCheckout({ ...valid, email })).toHaveProperty('email');
  });

  it.each(['41100', '4110011', '41100a', 'abcdef'])('rejects PIN %s', (pin) => {
    expect(validateCheckout({ ...valid, pin })).toHaveProperty('pin');
  });

  it('enforces minimum lengths for name and address', () => {
    const errors = validateCheckout({ ...valid, name: 'A', address: 'Road' });
    expect(Object.keys(errors)).toEqual(['name', 'address']);
  });
});

describe('makeOrderNumber', () => {
  it('produces ORD- followed by 6 digits', () => {
    expect(makeOrderNumber(() => 0)).toBe('ORD-100000');
    expect(makeOrderNumber(() => 0.999999)).toMatch(/^ORD-\d{6}$/);
  });
});
