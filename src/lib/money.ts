// All money in this app is an integer number of paise (₹1 = 100 paise).
// Integers avoid floating-point surprises such as 0.1 + 0.2 = 0.30000000000000004.

const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const withPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats paise for display: 102700 → "₹1,027", 4950 → "₹49.50". */
export function formatPrice(paise: number): string {
  const formatter = paise % 100 === 0 ? wholeRupees : withPaise;
  return formatter.format(paise / 100);
}

/** Converts whole rupees to paise: rupees(599) → 59900. Keeps data files readable. */
export function rupees(amount: number): number {
  return Math.round(amount * 100);
}
