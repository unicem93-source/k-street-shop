import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CART_STORAGE_KEY,
  addItem,
  cartTotals,
  parseStoredCart,
  removeLine,
  serializeCart,
  setQuantity,
  type CartLine,
  type CartTotals,
  type NewCartItem,
} from '../lib/cart';

interface CartApi {
  lines: CartLine[];
  totals: CartTotals;
  /** Adds one item. Returns true if the line was already at the maximum quantity. */
  add: (item: NewCartItem) => boolean;
  setQty: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartApi | null>(null);

function loadCart(): CartLine[] {
  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return []; // storage blocked (e.g. some private-browsing modes)
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Passing the function (not its result) means it only runs on the first render.
  const [lines, setLines] = useState<CartLine[]>(loadCart);

  // Save on every change. If the stored data was invalid, this also overwrites it.
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines));
    } catch {
      // Storage unavailable: the cart still works for this visit.
    }
  }, [lines]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) setLines(parseStoredCart(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const api = useMemo<CartApi>(
    () => ({
      lines,
      totals: cartTotals(lines),
      add: (item) => {
        const result = addItem(lines, item);
        setLines(result.lines);
        return result.capped;
      },
      setQty: (key, quantity) => setLines((prev) => setQuantity(prev, key, quantity)),
      remove: (key) => setLines((prev) => removeLine(prev, key)),
      clear: () => setLines([]),
    }),
    [lines],
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
