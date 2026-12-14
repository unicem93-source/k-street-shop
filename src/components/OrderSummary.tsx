import { FREE_SHIPPING_THRESHOLD, type CartTotals } from '../lib/cart';
import { formatPrice } from '../lib/money';

/** Subtotal / shipping / total block, shared by cart, checkout and confirmation. */
export function OrderSummary({ totals, showNudge = false }: { totals: CartTotals; showNudge?: boolean }) {
  const missing = FREE_SHIPPING_THRESHOLD - totals.subtotal;
  return (
    <div className="summary">
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd data-testid="subtotal">{formatPrice(totals.subtotal)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd data-testid="shipping">
            {totals.subtotal > 0 && totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}
          </dd>
        </div>
        <div className="summary-total">
          <dt>Total</dt>
          <dd data-testid="total">{formatPrice(totals.total)}</dd>
        </div>
      </dl>
      {showNudge && totals.subtotal > 0 && missing > 0 && (
        <p className="hint" data-testid="shipping-nudge">
          Add {formatPrice(missing)} more for free shipping.
        </p>
      )}
    </div>
  );
}
