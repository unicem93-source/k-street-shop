// Demo accounts that live only in this browser.
// Honest caveat for interviews: anything in the browser can be read by whoever uses the device,
// so this is NOT real security. It shows good habits (hashing, generic errors, safe redirects)
// that carry over to a real backend.

import { areValidLines, type CartLine, type CartTotals } from './cart';
import { isEmail } from './checkout';

export const ACCOUNTS_STORAGE_KEY = 'shop-accounts-v1';
export const SESSION_STORAGE_KEY = 'shop-session-v1';
export const PBKDF2_ITERATIONS = 100_000;

export interface SavedOrder {
  orderNumber: string;
  placedAt: string; // ISO date
  lines: CartLine[];
  totals: CartTotals; // what was paid at the time (history keeps old prices)
}

export interface Account {
  id: string;
  name: string;
  email: string; // stored lower-case
  salt: string; // hex
  passwordHash: string; // hex, PBKDF2-SHA-256
  createdAt: string; // ISO date
  orders: SavedOrder[];
}

// ---------- Validation ----------

export interface SignUpValues {
  name: string;
  email: string;
  password: string;
  confirm: string;
}
export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

export interface LogInValues {
  email: string;
  password: string;
}
export type LogInErrors = Partial<Record<keyof LogInValues, string>>;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** 8+ characters with at least one letter and one digit. */
export const isStrongEnough = (password: string) =>
  password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

export function validateSignUp(values: SignUpValues, existingEmails: string[]): SignUpErrors {
  const errors: SignUpErrors = {};
  const name = values.name.trim();
  const email = normalizeEmail(values.email);

  if (!name) errors.name = 'Please enter your name.';
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.';

  if (!email) errors.email = 'Please enter your email address.';
  else if (!isEmail(email)) errors.email = 'Please enter a valid email, like name@example.com.';
  else if (existingEmails.includes(email)) errors.email = 'An account with this email already exists. Try logging in.';

  if (!values.password) errors.password = 'Please choose a password.';
  else if (!isStrongEnough(values.password)) {
    errors.password = 'Use at least 8 characters, including a letter and a number.';
  }

  if (!values.confirm) errors.confirm = 'Please repeat your password.';
  else if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.';

  return errors;
}

export function validateLogIn(values: LogInValues): LogInErrors {
  const errors: LogInErrors = {};
  if (!values.email.trim()) errors.email = 'Please enter your email address.';
  if (!values.password) errors.password = 'Please enter your password.';
  return errors;
}

/** Shown for BOTH unknown email and wrong password, so the form doesn't reveal who has an account. */
export const LOGIN_FAILED_MESSAGE = 'Email or password is incorrect.';

// ---------- Password hashing (Web Crypto, available in browsers and Node) ----------

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)));

export function makeSalt(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

export async function hashPassword(password: string, saltHex: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function verifyPassword(account: Account, password: string): Promise<boolean> {
  return (await hashPassword(password, account.salt)) === account.passwordHash;
}

export async function createAccount(values: SignUpValues, now = new Date()): Promise<Account> {
  const salt = makeSalt();
  return {
    id: crypto.randomUUID(),
    name: values.name.trim(),
    email: normalizeEmail(values.email),
    salt,
    passwordHash: await hashPassword(values.password, salt),
    createdAt: now.toISOString(),
    orders: [],
  };
}

// ---------- Safe redirects ----------

/** Only allow same-site paths like "/account". Blocks "https://evil.example" and "//evil.example". */
export function safeReturnPath(next: string | null, fallback = '/account'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}

// ---------- Storage ----------

const isHex = (v: unknown, length?: number) =>
  typeof v === 'string' && /^[0-9a-f]+$/.test(v) && (length === undefined || v.length === length);
const isIsoDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isMoney = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

function isSavedOrder(value: unknown): value is SavedOrder {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  const t = o.totals as Record<string, unknown> | null;
  return (
    typeof o.orderNumber === 'string' &&
    isIsoDate(o.placedAt) &&
    areValidLines(o.lines) &&
    typeof t === 'object' &&
    t !== null &&
    isMoney(t.itemCount) &&
    isMoney(t.subtotal) &&
    isMoney(t.shipping) &&
    isMoney(t.total)
  );
}

function isAccount(value: unknown): value is Account {
  if (typeof value !== 'object' || value === null) return false;
  const a = value as Record<string, unknown>;
  return (
    typeof a.id === 'string' &&
    typeof a.name === 'string' &&
    typeof a.email === 'string' &&
    isEmail(a.email) &&
    isHex(a.salt, 32) &&
    isHex(a.passwordHash, 64) &&
    isIsoDate(a.createdAt) &&
    Array.isArray(a.orders) &&
    a.orders.every(isSavedOrder)
  );
}

/** Missing, broken or tampered data → no accounts (never a crash). */
export function parseAccounts(raw: string | null): Account[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) && data.every(isAccount) ? data : [];
  } catch {
    return [];
  }
}

/** Returns the signed-in account id, or null if the session is missing or points nowhere. */
export function parseSession(raw: string | null, accounts: Account[]): string | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    const id = (data as { accountId?: unknown } | null)?.accountId;
    return typeof id === 'string' && accounts.some((a) => a.id === id) ? id : null;
  } catch {
    return null;
  }
}
