import { Link } from 'react-router';
import { PageTitle } from '../components/Layout';
import { LineItemList } from '../components/LineItem';
import { OrderSummary } from '../components/OrderSummary';
import { useAuth } from '../state/AuthContext';
import { useOrder } from '../state/OrderContext';

export function ConfirmationPage() {
  const { lastOrder } = useOrder();
  const { user } = useAuth();

  // The order only exists in memory, so a reload or a direct visit lands here.
  if (!lastOrder) {
    return (
      <section className="empty-state">
        <PageTitle title="Order" />
        <h1>No recent order</h1>
        <p>Order details are only kept until you leave or reload the page.</p>
        <Link to="/shop" className="button">
          Back to the shop
        </Link>
      </section>
    );
  }

  return (
    <section className="confirmation">
      <PageTitle title="Order confirmed" />
      <svg viewBox="0 0 64 64" aria-hidden="true" className="confirm-icon">
        <circle cx="32" cy="32" r="30" fill="#3d8b6a" />
        <path d="M19 33l9 9 18-19" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h1>Thank you, {lastOrder.name}!</h1>
      <p>
        Your demo order <strong data-testid="order-number">{lastOrder.orderNumber}</strong> is confirmed.
      </p>
      <p className="muted">
        In a real shop we’d email {lastOrder.email} and ship to {lastOrder.city}. This is a demo: no email is sent and
        no payment is taken.
      </p>

      <div className="confirmation-card">
        <h2>Order summary</h2>
        <LineItemList lines={lastOrder.lines} />
        <OrderSummary totals={lastOrder.totals} />
      </div>

      <div className="button-row">
        <Link to="/shop" className="button">
          Continue shopping
        </Link>
        {user && (
          <Link to="/account" className="button button-secondary">
            View my orders
          </Link>
        )}
      </div>
    </section>
  );
}
