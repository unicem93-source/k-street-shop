import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { PageTitle } from '../components/Layout';
import { LineItemList } from '../components/LineItem';
import { formatPrice } from '../lib/money';
import { useAuth } from '../state/AuthContext';

const formatDate = (iso: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(iso));

export function AccountPage() {
  const { user, logOut, deleteAccount } = useAuth();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [left, setLeft] = useState(false);

  // One rule decides where signed-out visitors go:
  // just logged out / deleted → home; otherwise (protected page) → log in, then come back.
  if (!user) return <Navigate to={left ? '/' : '/account/login?next=/account'} replace />;

  const leave = (action: () => void) => {
    setLeft(true);
    action();
  };

  return (
    <section className="account">
      <PageTitle title="My account" />
      <h1>Hi, {user.name}</h1>

      <div className="account-grid">
        <div className="account-card">
          <h2>Profile</h2>
          <dl className="profile-list">
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd data-testid="profile-email">{user.email}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
          <button type="button" className="button button-wide" onClick={() => leave(logOut)}>
            Log out
          </button>

          <div className="danger-zone">
            {confirmingDelete ? (
              <>
                <p role="alert">Delete your demo account and its order history from this browser? This can’t be undone.</p>
                <div className="button-row">
                  <button type="button" className="button button-danger" onClick={() => leave(deleteAccount)}>
                    Yes, delete my account
                  </button>
                  <button type="button" className="button button-secondary" onClick={() => setConfirmingDelete(false)}>
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="link-button" onClick={() => setConfirmingDelete(true)}>
                Delete account
              </button>
            )}
          </div>
        </div>

        <div className="account-card">
          <h2>Order history</h2>
          {user.orders.length === 0 ? (
            <p className="muted" data-testid="no-orders">
              No orders yet. <Link to="/shop">Start shopping</Link>
            </p>
          ) : (
            <ul className="order-list">
              {user.orders.map((order) => (
                <li key={order.orderNumber} className="order-item" data-testid="order-item">
                  <details>
                    <summary>
                      <span className="order-number">{order.orderNumber}</span>
                      <span className="muted">{formatDate(order.placedAt)}</span>
                      <span>
                        {order.totals.itemCount} {order.totals.itemCount === 1 ? 'item' : 'items'}
                      </span>
                      <strong data-testid="order-total">{formatPrice(order.totals.total)}</strong>
                    </summary>
                    <LineItemList lines={order.lines} />
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
