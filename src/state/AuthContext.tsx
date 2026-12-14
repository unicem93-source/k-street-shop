import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ACCOUNTS_STORAGE_KEY,
  LOGIN_FAILED_MESSAGE,
  SESSION_STORAGE_KEY,
  createAccount,
  normalizeEmail,
  parseAccounts,
  parseSession,
  validateLogIn,
  validateSignUp,
  verifyPassword,
  type Account,
  type LogInErrors,
  type LogInValues,
  type SavedOrder,
  type SignUpErrors,
  type SignUpValues,
} from '../lib/auth';

/** What the UI may see about the signed-in user (no salt or hash). */
export interface CurrentUser {
  name: string;
  email: string;
  createdAt: string;
  orders: SavedOrder[];
}

interface AuthApi {
  user: CurrentUser | null;
  signUp: (values: SignUpValues) => Promise<SignUpErrors>; // {} means success
  logIn: (values: LogInValues) => Promise<LogInErrors & { form?: string }>;
  logOut: () => void;
  saveOrder: (order: SavedOrder) => void;
  deleteAccount: () => void;
}

const AuthContext = createContext<AuthApi | null>(null);

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable: accounts work for this visit only.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>(() => parseAccounts(read(ACCOUNTS_STORAGE_KEY)));
  const [sessionId, setSessionId] = useState<string | null>(() => parseSession(read(SESSION_STORAGE_KEY), accounts));

  useEffect(() => write(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts)), [accounts]);
  useEffect(() => write(SESSION_STORAGE_KEY, sessionId ? JSON.stringify({ accountId: sessionId }) : null), [sessionId]);

  const api = useMemo<AuthApi>(() => {
    const account = accounts.find((a) => a.id === sessionId) ?? null;
    return {
      user: account && {
        name: account.name,
        email: account.email,
        createdAt: account.createdAt,
        orders: account.orders,
      },

      signUp: async (values) => {
        const errors = validateSignUp(values, accounts.map((a) => a.email));
        if (Object.keys(errors).length) return errors;
        const created = await createAccount(values);
        setAccounts((prev) => [...prev, created]);
        setSessionId(created.id);
        return {};
      },

      logIn: async (values) => {
        const errors = validateLogIn(values);
        if (Object.keys(errors).length) return errors;
        const found = accounts.find((a) => a.email === normalizeEmail(values.email));
        // Same message for "no such email" and "wrong password".
        if (!found || !(await verifyPassword(found, values.password))) return { form: LOGIN_FAILED_MESSAGE };
        setSessionId(found.id);
        return {};
      },

      logOut: () => setSessionId(null),

      saveOrder: (order) => {
        if (!sessionId) return;
        setAccounts((prev) => prev.map((a) => (a.id === sessionId ? { ...a, orders: [order, ...a.orders] } : a)));
      },

      deleteAccount: () => {
        setAccounts((prev) => prev.filter((a) => a.id !== sessionId));
        setSessionId(null);
      },
    };
  }, [accounts, sessionId]);

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
