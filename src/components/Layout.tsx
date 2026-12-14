import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { BRAND_NAME } from '../brand';
import { CATEGORIES, CUSTOM_TEE_ID, type Category, type Style } from '../data/products';
import { FREE_SHIPPING_THRESHOLD } from '../lib/cart';
import { formatPrice } from '../lib/money';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { BagIcon, BrushIcon, ChevronIcon, CloseIcon, GridIcon, HomeIcon, MenuIcon, SearchIcon, UserIcon } from './icons';

/** Where a sub-style link goes. "Design your own" opens the blank-tee customizer. */
export const styleHref = (category: Category, style: Style) =>
  style === 'custom' ? `/customize/${CUSTOM_TEE_ID}` : `/shop?category=${category}&style=${style}`;

function BrandLink() {
  return (
    <Link to="/" className="brand">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="brand-mark">
        <rect width="32" height="32" rx="9" fill="currentColor" />
        <path d="M9 10l4-2.5h6L23 10l3.5 3-2 3.5-2.5-1.2V25h-12v-9.7L7.5 16.5l-2-3.5z" fill="#ffd6e0" />
      </svg>
      <span>{BRAND_NAME}</span>
    </Link>
  );
}

/** Search box: submitting shows results on /shop?q=… */
function SearchForm({ id, onDone }: { id: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    onDone?.();
  };
  return (
    <form role="search" className="search-form" onSubmit={submit}>
      <label htmlFor={id} className="visually-hidden">
        Search products
      </label>
      <input
        id={id}
        type="search"
        placeholder="Search tees, skirts…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        maxLength={40}
      />
      <button type="submit" aria-label="Search">
        <SearchIcon />
      </button>
    </form>
  );
}

function CartLink() {
  const { totals } = useCart();
  const count = totals.itemCount;
  return (
    <NavLink to="/cart" className="icon-link cart-link" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <BagIcon />
      <span className="badge" data-testid="cart-count">
        {count}
      </span>
    </NavLink>
  );
}

function AccountLink() {
  const { user } = useAuth();
  return (
    <NavLink
      to={user ? '/account' : '/account/login'}
      className="icon-link account-link"
      aria-label={user ? `My account (${user.name})` : 'Log in'}
    >
      <UserIcon />
      <span className="account-text" data-testid="account-label">
        {user ? `Hi, ${user.name.split(' ')[0]}` : 'Log in'}
      </span>
    </NavLink>
  );
}

/** Desktop navigation with category dropdowns. */
function DesktopNav() {
  const [open, setOpen] = useState<Category | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const location = useLocation();

  // Close on navigation…
  useEffect(() => {
    setOpen(null);
  }, [location.pathname, location.search]);

  // …and on Escape or a click outside the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const onClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <nav aria-label="Main" className="main-nav" ref={navRef}>
      <ul>
        <li>
          <NavLink to="/" end>
            Home
          </NavLink>
        </li>
        <li>
          <NavLink to="/shop" end>
            Shop all
          </NavLink>
        </li>
        {CATEGORIES.map((cat) => (
          <li key={cat.id} className="has-menu">
            <button
              type="button"
              aria-expanded={open === cat.id}
              aria-controls={`menu-${cat.id}`}
              onClick={() => setOpen((o) => (o === cat.id ? null : cat.id))}
            >
              {cat.label}
              <ChevronIcon />
            </button>
            {open === cat.id && (
              <div id={`menu-${cat.id}`} className="dropdown">
                <ul>
                  <li>
                    <Link to={`/shop?category=${cat.id}`} className="dropdown-all">
                      All {cat.label.toLowerCase()}
                    </Link>
                  </li>
                  {cat.styles.map((s) => (
                    <li key={s.id}>
                      <Link to={styleHref(cat.id, s.id)}>{s.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
        <li>
          <NavLink to="/customize">Customize</NavLink>
        </li>
      </ul>
    </nav>
  );
}

/** Mobile slide-out menu built on the native <dialog> (focus trap + Escape for free). */
function MobileMenu({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const { user, logOut } = useAuth();
  const close = () => dialogRef.current?.close();
  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-label="Menu"
      onClick={(e) => {
        // Close when a link is tapped, or when the dark backdrop (the dialog itself) is tapped.
        if (e.target === e.currentTarget || (e.target as HTMLElement).closest('a')) close();
      }}
    >
      <div className="drawer-inner">
        <div className="drawer-head">
          <BrandLink />
          <button type="button" className="icon-button" aria-label="Close menu" onClick={close}>
            <CloseIcon />
          </button>
        </div>
        <SearchForm id="drawer-search" onDone={close} />
        <ul className="drawer-links">
          <li>
            <Link to="/">Home</Link>
          </li>
          <li>
            <Link to="/shop">Shop all</Link>
          </li>
          <li>
            <Link to="/customize">Customize studio</Link>
          </li>
        </ul>
        {CATEGORIES.map((cat) => (
          <section key={cat.id} className="drawer-section" aria-labelledby={`drawer-${cat.id}`}>
            <h2 id={`drawer-${cat.id}`}>{cat.label}</h2>
            <ul className="drawer-links">
              <li>
                <Link to={`/shop?category=${cat.id}`}>All {cat.label.toLowerCase()}</Link>
              </li>
              {cat.styles.map((s) => (
                <li key={s.id}>
                  <Link to={styleHref(cat.id, s.id)}>{s.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="drawer-section" aria-labelledby="drawer-account">
          <h2 id="drawer-account">{user ? `Signed in as ${user.name}` : 'Account'}</h2>
          <ul className="drawer-links">
            {user ? (
              <>
                <li>
                  <Link to="/account">My profile & orders</Link>
                </li>
                <li>
                  <button
                    type="button"
                    className="drawer-button"
                    onClick={() => {
                      logOut();
                      close();
                    }}
                  >
                    Log out
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/account/login">Log in</Link>
                </li>
                <li>
                  <Link to="/account/signup">Create account</Link>
                </li>
              </>
            )}
          </ul>
        </section>
      </div>
    </dialog>
  );
}

function Header() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      {/* Outside the sticky header, so it scrolls away and the header stays slim. */}
      <p className="announcement">
        Free shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)} · Demo shop: no real payments
      </p>
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="icon-button menu-toggle"
          aria-label="Open menu"
          aria-haspopup="dialog"
          onClick={() => dialogRef.current?.showModal()}
        >
          <MenuIcon />
        </button>
        <BrandLink />
        <DesktopNav />
        <div className="header-actions">
          <div className="header-search">
            <SearchForm id="header-search" />
          </div>
          <AccountLink />
          <CartLink />
        </div>
      </div>
      <MobileMenu dialogRef={dialogRef} />
    </header>
    </>
  );
}

/** App-style tab bar, shown on phones only. */
function BottomNav() {
  const { user } = useAuth();
  return (
    <nav aria-label="Quick links" className="bottom-nav">
      <NavLink to="/" end>
        <HomeIcon />
        <span>Home</span>
      </NavLink>
      <NavLink to="/shop">
        <GridIcon />
        <span>Shop</span>
      </NavLink>
      <NavLink to="/customize">
        <BrushIcon />
        <span>Customize</span>
      </NavLink>
      <NavLink to={user ? '/account' : '/account/login'}>
        <UserIcon />
        <span>{user ? 'Profile' : 'Log in'}</span>
      </NavLink>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <BrandLink />
          <p className="muted">K-street inspired tees and knee-length midi skirts, made yours.</p>
        </div>
        <nav aria-label="Footer: shop">
          <h2>Shop</h2>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link to={`/shop?category=${c.id}`}>{c.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/customize">Customize studio</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Footer: account">
          <h2>Account</h2>
          <ul>
            <li>
              <Link to="/account">My profile</Link>
            </li>
            <li>
              <Link to="/cart">Cart</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="container footer-note">
        <p>
          {BRAND_NAME} is a fictional portfolio shop. Demo only: no real payments; accounts are stored only in your
          browser.
        </p>
      </div>
    </footer>
  );
}

/** Scroll to the top when the page (path) changes, but not when only filters (?query) change. */
function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: whatever an effect returns is treated as its cleanup function, and newer
  // browsers make scrollTo() return a Promise, which crashed React when it tried to "call" it.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * Netlify's free plan adds a fixed "Powered by Netlify" badge in the bottom-right corner.
 * It lives in its own frame, so our CSS can't move it. While it is visible we add space under
 * the mobile tab bar (the --host-badge variable), so the badge never covers a tab.
 * If the badge is switched off or dismissed, the space goes away again.
 */
const HOST_BADGE_ID = 'nl-badge-frame';
const HOST_BADGE_SPACE = '64px';

function useHostBadgeSpace() {
  useEffect(() => {
    let watched: HTMLElement | null = null;
    const update = () => {
      const badge = document.getElementById(HOST_BADGE_ID);
      if (badge !== watched) {
        badgeObserver.disconnect();
        resizeObserver.disconnect();
        watched = badge;
        if (badge) {
          badgeObserver.observe(badge, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
          resizeObserver.observe(badge);
        }
      }
      const style = badge && getComputedStyle(badge);
      const visible =
        !!badge && badge.getBoundingClientRect().height > 0 && style!.display !== 'none' && style!.visibility !== 'hidden';
      document.documentElement.style.setProperty('--host-badge', visible ? HOST_BADGE_SPACE : '0px');
    };
    const badgeObserver = new MutationObserver(update);
    const resizeObserver = new ResizeObserver(update);
    const bodyObserver = new MutationObserver(update); // the badge is injected after our page loads
    bodyObserver.observe(document.body, { childList: true });
    update();
    return () => {
      bodyObserver.disconnect();
      badgeObserver.disconnect();
      resizeObserver.disconnect();
      document.documentElement.style.removeProperty('--host-badge');
    };
  }, []);
}

export function Layout() {
  useHostBadgeSpace();
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ScrollToTop />
      <Header />
      <main id="main" className="container site-main">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}

/** Sets the browser tab title. React 19 moves <title> into <head> automatically. */
export function PageTitle({ title }: { title: string }) {
  return <title>{`${title} · ${BRAND_NAME}`}</title>;
}
