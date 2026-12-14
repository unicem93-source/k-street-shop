import { describe, expect, it } from 'vitest';
import {
  createAccount,
  hashPassword,
  isStrongEnough,
  parseAccounts,
  parseSession,
  safeReturnPath,
  validateLogIn,
  validateSignUp,
  verifyPassword,
  type Account,
} from './auth';

const good = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'kpop2027', confirm: 'kpop2027' };

describe('validateSignUp', () => {
  it('accepts valid details', () => {
    expect(validateSignUp(good, [])).toEqual({});
  });

  it('flags every empty field', () => {
    expect(Object.keys(validateSignUp({ name: '', email: '', password: '', confirm: '' }, []))).toEqual([
      'name',
      'email',
      'password',
      'confirm',
    ]);
  });

  it('rejects an email that is already registered, ignoring case and spaces', () => {
    expect(validateSignUp({ ...good, email: '  ASHA@example.COM ' }, ['asha@example.com']).email).toMatch(/already exists/);
  });

  it.each(['short1', 'onlyletters', '12345678'])('rejects weak password %s', (password) => {
    expect(validateSignUp({ ...good, password, confirm: password }, []).password).toBeDefined();
  });

  it('requires the passwords to match', () => {
    expect(validateSignUp({ ...good, confirm: 'kpop2028' }, []).confirm).toBe('Passwords do not match.');
  });

  it('isStrongEnough needs 8+ chars with a letter and a digit', () => {
    expect(isStrongEnough('abcdefg1')).toBe(true);
    expect(isStrongEnough('abcdef1')).toBe(false);
  });
});

describe('validateLogIn', () => {
  it('only checks the fields are filled', () => {
    expect(validateLogIn({ email: '', password: '' })).toEqual({
      email: 'Please enter your email address.',
      password: 'Please enter your password.',
    });
    expect(validateLogIn({ email: 'a@b.co', password: 'x' })).toEqual({});
  });
});

describe('password hashing', () => {
  it('is deterministic for the same password and salt', async () => {
    const salt = '00112233445566778899aabbccddeeff';
    expect(await hashPassword('kpop2027', salt, 1000)).toBe(await hashPassword('kpop2027', salt, 1000));
  });

  it('gives different hashes for different salts', async () => {
    const a = await hashPassword('kpop2027', '00000000000000000000000000000000', 1000);
    const b = await hashPassword('kpop2027', 'ffffffffffffffffffffffffffffffff', 1000);
    expect(a).not.toBe(b);
  });

  it('creates an account that never contains the plain password', async () => {
    const account = await createAccount(good);
    expect(account.email).toBe('asha@example.com');
    expect(account.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(account)).not.toContain('kpop2027');
    expect(await verifyPassword(account, 'kpop2027')).toBe(true);
    expect(await verifyPassword(account, 'kpop2028')).toBe(false);
  });
});

describe('storage parsing', () => {
  const account: Account = {
    id: 'abc',
    name: 'Asha',
    email: 'asha@example.com',
    salt: '00112233445566778899aabbccddeeff',
    passwordHash: 'a'.repeat(64),
    createdAt: '2026-12-14T10:00:00.000Z',
    orders: [
      {
        orderNumber: 'ORD-123456',
        placedAt: '2026-12-14T10:05:00.000Z',
        lines: [{ productId: 'cropped-rib-tee', size: 'M', quantity: 1 }],
        totals: { itemCount: 1, subtotal: 39900, shipping: 4900, total: 44800 },
      },
    ],
  };

  it('round-trips valid accounts', () => {
    expect(parseAccounts(JSON.stringify([account]))).toEqual([account]);
  });

  it.each([
    ['missing', null],
    ['not JSON', '{oops'],
    ['not an array', '{}'],
    ['a bad email', JSON.stringify([{ ...account, email: 'nope' }])],
    ['a plain-text password field', JSON.stringify([{ ...account, passwordHash: 'kpop2027' }])],
    ['an order with an unknown product', JSON.stringify([{ ...account, orders: [{ ...account.orders[0], lines: [{ productId: 'x', size: 'M', quantity: 1 }] }] }])],
  ])('returns no accounts when data is %s', (_label, raw) => {
    expect(parseAccounts(raw)).toEqual([]);
  });

  it('accepts a session only if it points to an existing account', () => {
    expect(parseSession(JSON.stringify({ accountId: 'abc' }), [account])).toBe('abc');
    expect(parseSession(JSON.stringify({ accountId: 'ghost' }), [account])).toBeNull();
    expect(parseSession('{oops', [account])).toBeNull();
    expect(parseSession(null, [account])).toBeNull();
  });
});

describe('safeReturnPath', () => {
  it('allows same-site paths', () => {
    expect(safeReturnPath('/checkout')).toBe('/checkout');
  });

  it.each([null, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)'])(
    'falls back to /account for %s',
    (next) => {
      expect(safeReturnPath(next)).toBe('/account');
    },
  );
});
