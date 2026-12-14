import { describe, expect, it } from 'vitest';
import { formatPrice, rupees } from './money';

describe('money', () => {
  it('converts rupees to integer paise', () => {
    expect(rupees(599)).toBe(59900);
    expect(rupees(0.1) + rupees(0.2)).toBe(rupees(0.3)); // no floating-point drift
  });

  it('formats whole rupees without decimals, using Indian digit grouping', () => {
    expect(formatPrice(102700)).toBe('₹1,027');
    expect(formatPrice(0)).toBe('₹0');
    expect(formatPrice(10000000)).toBe('₹1,00,000');
  });

  it('shows paise when the amount is not a whole rupee', () => {
    expect(formatPrice(4950)).toBe('₹49.50');
  });
});
