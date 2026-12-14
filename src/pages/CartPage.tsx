import { Link } from 'react-router';
import { PageTitle } from '../components/Layout';
import { LineItemInfo } from '../components/LineItem';
import { OrderSummary } from '../components/OrderSummary';
import { getProduct } from '../data/products';
import { MAX_QTY, MIN_QTY, lineKey, lineTotal } from '../lib/cart';
import { formatPrice } from '../lib/money';
import { useCart } from '../state/CartContext';

export function CartPage() {
  const { lines, totals, setQty, remove } = useCart();

  if (lines.length === 0) {
    return (
      <section className="empty-state">
        <PageTitle title="Cart" />
        <h1>Your cart is empty</h1>
        <p>Find something you love, or design your own tee.</p>
        <div className="hero-actions">
          <Link to="/shop" className="button">
            Browse the shop
          </Link>
          <Link to="/customize" className="button button-secondary">
            Customize something
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageTitle title="Cart" />
      <h1>Your cart</h1>
      <div className="cart-layout">
        <ul className="cart-lines">
          {lines.map((line) => {
            const key = lineKey(line);
            const name = getProduct(line.productId)!.name;
            return (
              <li key={key} className="cart-line" data-testid="cart-line">
                <LineItemInfo line={line} />
                <div className="line-controls">
                  <div className="qty" role="group" aria-label={`Quantity of ${name}`}>
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${name}`}
                      disabled={line.quantity <= MIN_QTY}
                      onClick={() => setQty(key, line.quantity - 1)}
                    >
                      −
                    </button>
                    <output data-testid="line-qty" aria-live="polite">
                      {line.quantity}
                    </output>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${name}`}
                      disabled={line.quantity >= MAX_QTY}
                      onClick={() => setQty(key, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="line-total" data-testid="line-total">
                    {formatPrice(lineTotal(line))}
                  </span>
                  <button type="button" className="link-button" onClick={() => remove(key)}>
                    Remove<span className="visually-hidden"> {name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="cart-aside" aria-label="Order summary">
          <h2>Summary</h2>
          <OrderSummary totals={totals} showNudge />
          <Link to="/checkout" className="button button-wide">
            Go to checkout
          </Link>
          <Link to="/shop" className="continue-link">
            Continue shopping
          </Link>
        </aside>
      </div>
    </>
  );
}
