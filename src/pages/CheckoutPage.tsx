import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageTitle } from '../components/Layout';
import { LineItemList } from '../components/LineItem';
import { OrderSummary } from '../components/OrderSummary';
import {
  CHECKOUT_FIELDS,
  EMPTY_CHECKOUT,
  makeOrderNumber,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutValues,
} from '../lib/checkout';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useOrder } from '../state/OrderContext';

const FIELD_CONFIG: Record<keyof CheckoutValues, { label: string; type: string; autoComplete: string; inputMode?: 'numeric' }> = {
  name: { label: 'Full name', type: 'text', autoComplete: 'name' },
  email: { label: 'Email', type: 'email', autoComplete: 'email' },
  address: { label: 'Address', type: 'text', autoComplete: 'street-address' },
  city: { label: 'City', type: 'text', autoComplete: 'address-level2' },
  pin: { label: 'PIN code', type: 'text', autoComplete: 'postal-code', inputMode: 'numeric' },
};

export function CheckoutPage() {
  const { lines, totals, clear } = useCart();
  const { setLastOrder } = useOrder();
  const { user, saveOrder } = useAuth();
  const navigate = useNavigate();

  // Form values live only in this component's memory. The address is never saved.
  // Signed-in users get their name and email pre-filled.
  const [values, setValues] = useState<CheckoutValues>(() => ({
    ...EMPTY_CHECKOUT,
    name: user?.name ?? '',
    email: user?.email ?? '',
  }));
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitted, setSubmitted] = useState(false);
  // Set when an order is placed. The cart is cleared straight away, but the router
  // moves to the confirmation page a moment later, so without this flag the
  // "Your cart is empty" screen would flash in between.
  const [placed, setPlaced] = useState(false);

  if (placed) return null;

  if (lines.length === 0) {
    return (
      <section className="empty-state">
        <PageTitle title="Checkout" />
        <h1>Your cart is empty</h1>
        <p>Add something to your cart before checking out.</p>
        <Link to="/shop" className="button">
          Browse the shop
        </Link>
      </section>
    );
  }

  const handleChange = (field: keyof CheckoutValues, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // After the first submit, re-check as the user types so errors disappear once fixed.
    if (submitted) setErrors(validateCheckout(next));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validateCheckout(values);
    setErrors(found);

    const firstInvalid = CHECKOUT_FIELDS.find((f) => found[f]);
    if (firstInvalid) {
      document.getElementById(`field-${firstInvalid}`)?.focus();
      return;
    }

    const orderNumber = makeOrderNumber();
    setLastOrder({
      orderNumber,
      name: values.name.trim(),
      email: values.email.trim(),
      city: values.city.trim(),
      lines,
      totals,
    });
    // Signed in: keep a copy in the account's order history (items + totals only, no address).
    if (user) saveOrder({ orderNumber, placedAt: new Date().toISOString(), lines, totals });
    setPlaced(true);
    clear();
    navigate('/order-confirmation');
  };

  const errorCount = Object.keys(errors).length;

  return (
    <>
      <PageTitle title="Checkout" />
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form className="checkout-form" noValidate onSubmit={handleSubmit} aria-describedby="demo-note">
          <p id="demo-note" className="notice">
            <strong>Demo order: no payment taken.</strong> Your address is never saved or sent anywhere.
          </p>
          <p className="hint" data-testid="account-hint">
            {user ? (
              <>Signed in as {user.email}. This order will appear in your order history.</>
            ) : (
              <>
                Checking out as a guest. <Link to="/account/login?next=/checkout">Log in</Link> to save your order
                history.
              </>
            )}
          </p>

          {submitted && errorCount > 0 && (
            <p className="form-error-summary" role="alert" data-testid="error-summary">
              Please fix {errorCount} {errorCount === 1 ? 'field' : 'fields'} below.
            </p>
          )}

          {CHECKOUT_FIELDS.map((field) => {
            const cfg = FIELD_CONFIG[field];
            const error = errors[field];
            return (
              <div key={field} className="field">
                <label htmlFor={`field-${field}`}>{cfg.label}</label>
                <input
                  id={`field-${field}`}
                  name={field}
                  type={cfg.type}
                  inputMode={cfg.inputMode}
                  autoComplete={cfg.autoComplete}
                  value={values[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `error-${field}` : undefined}
                  maxLength={field === 'pin' ? 6 : 100}
                />
                {error && (
                  <p id={`error-${field}`} className="field-error" data-testid={`error-${field}`}>
                    {error}
                  </p>
                )}
              </div>
            );
          })}

          <button type="submit" className="button button-wide">
            Place demo order
          </button>
        </form>

        <aside className="cart-aside" aria-label="Order summary">
          <h2>Your order</h2>
          <LineItemList lines={lines} />
          <OrderSummary totals={totals} />
        </aside>
      </div>
    </>
  );
}
