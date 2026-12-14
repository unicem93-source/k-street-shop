import { getProduct, isSize, type Size } from '../data/products';
import { customPrice, isCustomConfig, type CustomConfig } from './customizer';
import { rupees } from './money';

export const MIN_QTY = 1;
export const MAX_QTY = 10;
export const SHIPPING_FEE = rupees(49);
export const FREE_SHIPPING_THRESHOLD = rupees(999);
export const CART_STORAGE_KEY = 'shop-cart-v1';

/** What we store per cart line: ids and options only, never prices. */
export interface CartLine {
  productId: string;
  size: Size;
  quantity: number;
  custom?: CustomConfig; // present when the item was customized
}

export type NewCartItem = Omit<CartLine, 'quantity'>;

/** Two lines are the same item when product, size and every custom option match (case-sensitive). */
export function lineKey(line: NewCartItem): string {
  const c = line.custom;
  return JSON.stringify([
    line.productId,
    line.size,
    !!c,
    c?.colour,
    c?.sleeve,
    c?.design,
    c?.text,
    c?.hem,
    c?.waist,
    c?.printStyle,
  ]);
}

/** Price of ONE unit, always recalculated from the catalogue and pricing rules. */
export function unitPrice(line: NewCartItem): number {
  const product = getProduct(line.productId);
  if (!product) throw new Error(`Unknown product: ${line.productId}`);
  return line.custom ? customPrice(product, line.custom) : product.pricePaise;
}

export const lineTotal = (line: CartLine) => unitPrice(line) * line.quantity;

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(MIN_QTY, Math.floor(n)));

export interface AddResult {
  lines: CartLine[];
  /** True when the line was already at the maximum and could not grow. */
  capped: boolean;
}

/** Adds an item, merging with an identical existing line. Returns a NEW array. */
export function addItem(lines: CartLine[], item: NewCartItem, quantity = 1): AddResult {
  // Custom text is trimmed before saving, so "  Hi " and "Hi" are the same item.
  const clean: NewCartItem =
    item.custom?.text !== undefined ? { ...item, custom: { ...item.custom, text: item.custom.text.trim() } } : item;
  const key = lineKey(clean);
  const existing = lines.find((l) => lineKey(l) === key);

  if (!existing) {
    return { lines: [...lines, { ...clean, quantity: clampQty(quantity) }], capped: false };
  }
  const wanted = existing.quantity + quantity;
  return {
    lines: lines.map((l) => (l === existing ? { ...l, quantity: clampQty(wanted) } : l)),
    capped: wanted > MAX_QTY,
  };
}

export function setQuantity(lines: CartLine[], key: string, quantity: number): CartLine[] {
  return lines.map((l) => (lineKey(l) === key ? { ...l, quantity: clampQty(quantity) } : l));
}

export function removeLine(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((l) => lineKey(l) !== key);
}

// ---------- Totals ----------

export function shippingFor(subtotal: number): number {
  if (subtotal === 0) return 0; // empty cart
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

export interface CartTotals {
  itemCount: number; // total quantity, shown in the header badge
  subtotal: number;
  shipping: number;
  total: number;
}

export function cartTotals(lines: CartLine[]): CartTotals {
  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const shipping = shippingFor(subtotal);
  return {
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}

// ---------- Storage ----------

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.productId !== 'string') return false;
  const product = getProduct(v.productId);
  if (!product || !isSize(v.size)) return false;
  if (!Number.isInteger(v.quantity) || (v.quantity as number) < MIN_QTY || (v.quantity as number) > MAX_QTY) {
    return false;
  }
  // The blank Design Your Own Tee is always customized; other products may be.
  if (v.custom === undefined) return !product.isCustom;
  return isCustomConfig(product, v.custom);
}

/** True when every line is valid. Also used to validate saved order history. */
export function areValidLines(lines: unknown): lines is CartLine[] {
  return Array.isArray(lines) && lines.every(isCartLine);
}

/**
 * Reads the saved cart. Missing, broken or tampered data → empty cart (never a crash).
 * Stored shape: { "version": 1, "lines": [...] }
 */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return [];
    const { version, lines } = data as { version?: unknown; lines?: unknown };
    if (version !== 1 || !Array.isArray(lines)) return [];
    return lines.every(isCartLine) ? lines : [];
  } catch {
    return [];
  }
}

export function serializeCart(lines: CartLine[]): string {
  return JSON.stringify({ version: 1, lines });
}
