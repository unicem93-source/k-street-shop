import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CartLine, CartTotals } from '../lib/cart';

/** A placed demo order. Held in memory ONLY: it is never saved or sent anywhere. */
export interface PlacedOrder {
  orderNumber: string;
  name: string;
  email: string;
  city: string;
  lines: CartLine[];
  totals: CartTotals;
}

interface OrderApi {
  lastOrder: PlacedOrder | null;
  setLastOrder: (order: PlacedOrder) => void;
}

const OrderContext = createContext<OrderApi | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [lastOrder, setLastOrder] = useState<PlacedOrder | null>(null);
  return <OrderContext.Provider value={{ lastOrder, setLastOrder }}>{children}</OrderContext.Provider>;
}

export function useOrder(): OrderApi {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrder must be used inside <OrderProvider>');
  return ctx;
}
