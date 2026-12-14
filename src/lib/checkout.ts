export interface CheckoutValues {
  name: string;
  email: string;
  address: string;
  city: string;
  pin: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutValues, string>>;

export const EMPTY_CHECKOUT: CheckoutValues = { name: '', email: '', address: '', city: '', pin: '' };

/** Field order matters: focus moves to the FIRST invalid field in this order. */
export const CHECKOUT_FIELDS: (keyof CheckoutValues)[] = ['name', 'email', 'address', 'city', 'pin'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (value: string) => EMAIL.test(value.trim());
const PIN = /^\d{6}$/;

/** Returns an error message per invalid field. An empty object means the form is valid. */
export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const v = {
    name: values.name.trim(),
    email: values.email.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    pin: values.pin.trim(),
  };
  const errors: CheckoutErrors = {};

  if (!v.name) errors.name = 'Please enter your full name.';
  else if (v.name.length < 2) errors.name = 'Name must be at least 2 characters.';

  if (!v.email) errors.email = 'Please enter your email address.';
  else if (!EMAIL.test(v.email)) errors.email = 'Please enter a valid email, like name@example.com.';

  if (!v.address) errors.address = 'Please enter your address.';
  else if (v.address.length < 5) errors.address = 'Address must be at least 5 characters.';

  if (!v.city) errors.city = 'Please enter your city.';

  if (!v.pin) errors.pin = 'Please enter your PIN code.';
  else if (!PIN.test(v.pin)) errors.pin = 'PIN code must be exactly 6 digits.';

  return errors;
}

/** A random demo order number like "ORD-482913". Not linked to any real system. */
export function makeOrderNumber(random: () => number = Math.random): string {
  return `ORD-${String(Math.floor(random() * 900000) + 100000)}`;
}
