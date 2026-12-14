# StyleFit: K-street Style Shop + T-shirt Customizer

> Portfolio project. StyleFit is a fictional brand. No real payments are taken, and demo accounts live only in your own browser.

## 1. Product Requirements (PRD)

### Goal
Build a fast, mobile-friendly clothing shop that feels like a real e-commerce site (menus, categories, search, accounts) and shows the core flows (browse → pick → customize → cart → checkout), plus a live SVG customizer for every product. Static site, no backend.

### Style direction
Inspired by general **Korean street-fashion trends** ("2027 drop" theme): oversized and boxy tees, cropped baby tees, varsity graphics, ribbon/coquette details, and **knee-length midi skirts** (pleated, denim, satin slip). All artwork is original SVG. **No idol names, likenesses, logos or copied outfits.**

**Visual identity:** "Emerald & Saffron". A deep emerald header and footer, saffron call-to-action buttons and badges, a burnt-orange accent for tags, and product tiles that cycle through four soft tints, so the catalogue feels as rich as a big marketplace app without copying any marketplace's branding. The logo is a saffron "sparkle sticker" with stitched edges. All colours live as design tokens at the top of `src/styles.css`.

### Target user
- **Shopper:** a trend-aware shopper, mostly on a phone, who wants to browse quickly, design a personalised tee, and optionally keep an account with order history.
- **Reviewer (the real audience):** a recruiter or interviewer who can open the live link, create a demo account, and complete an order in under 2 minutes.

### Scope (MVP)
| In scope | Out of scope |
|---|---|
| Catalogue of 12 items: T-shirts and knee-length Midi skirts, each with sub-styles | Real payments, card fields |
| Header menus with category dropdowns, mobile slide-out menu, mobile bottom tab bar, search | Backend, database, real user accounts across devices |
| Home page: hero, categories, new arrivals, customizer promo | Image uploads, real product photos |
| Filter by category + sub-style, search by name, sort by price | Discount codes, tax, multiple currencies |
| Product page with details, size selection + Add to cart | Emails, password reset, inventory |
| Customizer for **every** product (tees and skirts) with live SVG preview and live price, plus a Customize studio page | |
| Cart in `localStorage`: change quantity, remove, subtotal/total | |
| Fake checkout with validation + confirmation page | |
| **Demo accounts:** sign up, log in, log out, profile with order history, delete account | |

### Navigation
- **Desktop header:** logo · Home · Shop all · T-shirts ▾ · Midi skirts ▾ · Customize · search · Account · Cart (badge).
- Category menus (▾) open a dropdown listing sub-styles; they close on Escape, outside click, or navigation.
- **Mobile header:** ☰ menu · logo · Account · Cart (badge). ☰ opens a slide-out menu with search, Customize studio, all categories and sub-styles, and account links.
- **Mobile bottom tab bar:** Home · Shop · Customize · Account (like shopping apps).
- **Footer:** links to categories, Customize studio and account pages.
- **Customize studio (`/customize`):** every product in one place, each opening its own customizer, with "Design your own tee" featured at the top.

### Categories and sub-styles
| Category | Sub-styles |
|---|---|
| T-shirts | Oversized · Crop & baby tees · Graphic tees · Design your own |
| Midi skirts (knee-length) | Pleated · Denim · Satin & slip |

URLs: `/shop?category=skirts&style=pleated&sort=price-asc&q=denim`

### User flows
1. **Browse:** Home → menu "Midi skirts ▸ Pleated" → sort "Price: low to high" → open a product.
2. **Search:** type "denim" → results page lists matching items.
3. **Buy a standard item:** Product page → pick a size → Add to cart → cart badge updates.
4. **Customize any product:** Product page → **Make it yours ▸ Customize this** (or the Customize studio) → tees: colour, sleeves, design, text · skirts: colour, print, print layout, hem, waist → preview and price update instantly → size → Add to cart.
5. **Manage cart:** change quantity (1–10), remove items; totals update; cart survives reload.
6. **Checkout:** submit empty form → inline errors → fix → Place order → confirmation with order number → cart empty.
7. **Account:** Sign up → (signed in) → checkout pre-fills name/email → order appears in Profile ▸ Order history → Log out → Log in again → history still there → Delete account.

### Catalogue (12 items, all drawn in SVG)
Price policy: **basic items ≤ ₹650 and fancy items ≤ ₹699, even fully customized** (enforced by a unit test that tries every option combination).

| Category / sub-style | Item | Price |
|---|---|---|
| T-shirts / Oversized | Everyday Oversized Tee | ₹449 |
| T-shirts / Oversized | Ringer Boxy Tee | ₹499 |
| T-shirts / Crop & baby | Ribbon Baby Tee | ₹499 |
| T-shirts / Crop & baby | Cropped Rib Tee | ₹399 |
| T-shirts / Graphic | Varsity 07 Graphic Tee | ₹529 |
| T-shirts / Design your own | Design Your Own Tee (blank white tee, opens customizer) | ₹449 |
| Midi skirts / Pleated | Pleated Tennis Midi Skirt | ₹579 |
| Midi skirts / Pleated | Check Pleated Midi Skirt (fancy) | ₹629 |
| Midi skirts / Denim | Button-Front Denim Midi | ₹549 |
| Midi skirts / Denim | Front-Slit Denim Midi | ₹579 |
| Midi skirts / Satin & slip | Satin Slip Midi Skirt | ₹579 |
| Midi skirts / Satin & slip | Lace-Trim Slip Midi (fancy) | ₹629 |

All skirts are knee-length midis. Sizes: XS, S, M, L, XL. A size must be chosen before adding to cart.

### Customization (every product)
Customizing is easy to find everywhere:
- Every product card has a **Customizable** badge.
- Every product page has a **Make it yours** panel right under the price (what you can change + colour swatches) with **Customize this**, which opens `/customize/:productId`.
- On phones, **Add to cart** and **Customize** stick to the bottom of the screen, above the tab bar, so they are never below the fold.
- The header / tab bar **Customize** link opens the Customize studio.

| Option | T-shirts | Midi skirts |
|---|---|---|
| Colour | Original colour, or one of 6 colours | same |
| Sleeve style | Half sleeve / Crop top / Full sleeve | n/a |
| Design / print | Chest graphic (7 options incl. None) | Print pattern (same 7 motifs) |
| Print layout | n/a | All-over small / All-over large / Border print (along the hem); greyed out until a print is chosen |
| Hem detail | n/a | Plain / Lace trim / Ruffle hem / Contrast band |
| Waist detail | n/a | Plain / Ribbon bow / Belt & buckle / Contrast waistband |
| Custom text | Up to 20 characters on the chest | n/a |

Each item starts "as sold" (e.g. the Lace-Trim Slip Midi starts with a lace hem and a ribbon bow). Choosing a design on the Varsity 07 tee replaces its printed "07" graphic.

### Pricing rules
All prices are in Indian Rupees and stored as **integer paise** (₹1 = 100 paise). Shown as e.g. `₹569`.

**Customized price = product price + colour + sleeve (tees) + design + text (tees)**. Skirt style options (print layout, hem, waist) are **free**, shown as "Included".

| Option | Choices | Price change |
|---|---|---|
| Colour | Original, White, Black, Heather grey, Navy | +₹0 |
| | Sage green, Coral (premium dyes) | +₹20 |
| Sleeve style (tees) | Half sleeve / Crop top / Full sleeve | +₹0 / +₹0 / +₹20 |
| Design (original, K-street inspired) | None | +₹0 |
| | Ribbon bow, Checkerboard, Cherries | +₹30 |
| | Y2K sparkles, Varsity 07, Butterfly | +₹50 |
| Custom text (tees) | Empty / Any text | +₹0 / +₹30 |
| Print layout, hem, waist (skirts) | Any | +₹0 |

Worked examples:
- Design Your Own Tee + Coral + Full sleeve + Butterfly + "HELLO" = 449 + 20 + 20 + 50 + 30 = **₹569**
- Check Pleated Midi + Sage green + Checkerboard = 629 + 20 + 30 = **₹679**
- Most expensive possible: Varsity 07 Tee fully loaded = 529 + 20 + 20 + 50 + 30 = **₹649** (basic); Check Pleated or Lace-Trim Midi fully loaded = 629 + 20 + 50 = **₹699** (fancy)

**Custom text rules**
- Leading/trailing spaces are trimmed. Text made of only spaces counts as empty (+₹0).
- Maximum 20 characters: typing beyond 20 is blocked, and a live counter shows e.g. `5/20`.
- Allowed: letters A–Z / a–z, digits 0–9, spaces and `. , ! ? ' - &`. Other characters are removed as you type.

**Cart**
- Line total = unit price × quantity. Subtotal = sum of line totals.
- Shipping = **₹49** flat; **free when subtotal is ₹999 or more** (₹998 → ₹49, ₹999 → free); **₹0** when the cart is empty.
- Total = subtotal + shipping. No tax.
- Unit prices are always recalculated from the catalogue and pricing rules, never trusted from storage.

### Cart behaviour
- **Merge:** same product + size + customization (every option, including hem and waist) → quantity increases. A customized item and the standard version are separate lines. Custom text is **case-sensitive** ("Hello" ≠ "hello").
- **Older saved carts/orders:** a customized skirt saved before hem/waist/layout existed is still valid and shown "as sold".
- **Quantity:** 1–10 per line. "−" disabled at 1 (use **Remove**); "+" disabled at 10. Adding to a line at 10 keeps 10 and shows a message.
- **Badge:** total quantity across all lines.
- **Storage:** invalid, missing or tampered cart data → empty cart, never a crash.

### Demo accounts
- **Sign up:** name (2+ chars), email (valid, not already registered, case-insensitive), password (8+ chars with at least one letter and one number), confirm password (must match). Signing up also signs you in.
- **Log in:** email + password. A wrong email or password shows one generic message ("Email or password is incorrect") so the form doesn't reveal which emails exist.
- **Log out:** from the header/menu or the profile page. The cart is kept.
- **Profile (`/account`):** name, email, member since, **order history** (order number, date, items, total), Log out, **Delete account** (removes the account and its history from this browser).
- Signed-in checkout pre-fills name and email and saves the order to the account's history. Guest checkout still works.
- Pages that need an account (`/account`) redirect to log in, then return. Only same-site paths are accepted as the return address.

### Errors and edge cases
- Unknown routes and product ids show a friendly **"Page not found"** page with a link back to the shop.
- Checkout with an empty cart shows an empty-cart message. The confirmation page without a just-placed order shows "No recent order".
- Search with no results shows a message and a "clear search" link.
- Invalid stored account or session data → treated as signed out, never a crash.

### Privacy and data rules
- `localStorage` holds: the cart; demo accounts (name, email, **salted PBKDF2 password hash**, order history); the current session (account id).
- **Passwords are never stored in plain text.** Forms say "Demo only: don't use a real password", because browser storage is not a secure server.
- Order history saves items, totals, order number and date only. **Addresses are never saved.**
- Guest checkout data lives only in memory and is gone after a reload. Nothing is ever sent to a server.
- No card or payment fields: "Demo order: no payment taken".

### Checkout validation
| Field | Rule |
|---|---|
| Full name | Required, 2+ characters |
| Email | Required, valid format |
| Address | Required, 5+ characters |
| City | Required |
| PIN code | Required, 6 digits |

Errors appear next to each field after submitting, and focus moves to the first invalid field.

### Success criteria
1. All seven user flows work on desktop and on a 375px-wide phone screen.
2. **Vitest unit tests** pass for pricing (₹569 and ₹679 examples, no item above ₹699), cart totals (₹998/₹999 boundary), checkout validation and account rules (validation, password hashing, storage parsing).
3. **Playwright end-to-end tests** pass for: navigation menus, browsing/filtering/search, customizer for tees and skirts (each option changes preview **and** price), cart totals, checkout validation, accounts, and mobile layout.
4. No raster images: all product art is SVG. Production JS under 110 KB gzipped.
5. Lighthouse mobile scores ≥ 90 for Performance and Accessibility.
6. Deployed on Vercel's free (Hobby) plan; deep links (e.g. `/product/satin-slip-midi`) load directly.

### Tech choices
React + Vite + TypeScript, React Router, plain CSS (no UI library), Web Crypto (PBKDF2) for demo password hashing, Vitest, Playwright, Vercel.

---

## 2. Running the project

Requires Node.js 24 (pinned as `24.x` in `package.json`, which Vercel also uses for builds).

```bash
npm install                        # install dependencies
npm run dev                        # dev server at http://localhost:5173
npm test                           # Vitest unit tests
npx playwright install chromium    # one-time browser download for E2E tests
npm run test:e2e                   # Playwright: builds the site, then runs desktop + mobile tests
npm run build                      # type-check + production build into /dist
npm run preview                    # serve /dist locally
```

## 3. Project structure

```
src/
  brand.ts              Brand name in one place
  data/products.ts      12 products, categories + sub-styles (art described as data)
  lib/                  Pure business logic: no React, fully unit-tested
    money.ts            Paise → "₹1,027" formatting
    customizer.ts       Option lists, price rules, custom-text rules
    cart.ts             Merge, quantity limits, totals, shipping, safe localStorage parsing
    checkout.ts         Form validation, demo order numbers
    auth.ts             Account validation, PBKDF2 hashing, safe account/session parsing
  state/                React Context: Cart (persisted), Auth (persisted), Order (memory only)
  components/           Layout (header menus, mobile drawer, bottom tabs), GarmentArt (every
                        tee/skirt + customization in SVG), designs (motifs), forms, …
  pages/                One component per route (home, shop, product, studio, customize, cart,
                        checkout, confirmation, login, sign up, account, 404)
e2e/                    Playwright tests
vercel.json             Build settings, SPA rewrite for deep links, cache + security headers
```

## 4. Testing strategy

| Layer | Tool | What it proves |
|---|---|---|
| Unit | Vitest (`src/**/*.test.ts`) | Pricing rules, ₹569/₹679 examples, ₹699 price ceiling, ₹998/₹999 boundary, merge rules, corrupted storage, form validation, password hashing |
| End-to-end | Playwright (`e2e/`) | Real user flows in a real browser against the production build, desktop and 375px phone |

- E2E expected prices are written out by hand, not imported from the app, so tests independently check the PRD.
- A shared fixture fails any E2E test if the page throws an uncaught error.

## 5. Deploying to Vercel (free)

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New… → Project →** import the GitHub repo. A free Hobby account is enough.
3. Vercel reads `vercel.json` (framework Vite, build `npm run build`, output `dist`) and the Node version from `package.json` (`24.x`). Leave the settings as they are and click **Deploy**.
4. Check a deep link such as `/product/satin-slip-midi` loads directly, and that an unknown URL shows the app's "Page not found" page.

Every push to `main` redeploys the live site; every pull request gets its own preview URL.

**What `vercel.json` does**
- `rewrites`: any URL without a matching file is served `index.html` (status 200), and React Router shows the right page. Without it, opening or refreshing `/product/…` would give Vercel's own 404. Real files (`/assets/*.js`, `/favicon.svg`) are served first, so they are not rewritten.
- `headers`: hashed files in `/assets/` are cached for a year (`immutable`; new builds get new filenames), plus `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

Alternative without Git: install the Vercel CLI (`npm i -g vercel`) and run `vercel --prod` in this folder; it uses the same `vercel.json`.

## 6. Key decisions (interview notes)

- **Money as integer paise.** Avoids floating-point errors; formatting happens only at display time with `Intl.NumberFormat('en-IN')`.
- **Business logic separated from UI.** Pure functions in `src/lib` are easy to unit test; components just call them.
- **Derived state, not duplicated state.** The customizer stores one `CustomConfig`; preview, price and breakdown are computed from it.
- **Backward-compatible data.** New skirt options are optional when reading storage, so carts and order history saved before they existed keep working (like a database migration with defaults).
- **Never trust storage.** Cart, accounts and session are validated on load; prices are recalculated.
- **Demo auth done responsibly.** Salted PBKDF2 hashes via Web Crypto, generic login errors, safe return-path redirects, a delete-account button, and a clear "don't use a real password" warning, while being honest that client-side auth is not real security.
- **Accessible navigation.** Dropdowns are buttons with `aria-expanded`; the mobile menu is a native `<dialog>` (focus trap, Escape and inert background for free).
- **SVG instead of images, drawn like flat-lay product photos.** Each garment is layered: drop shadow → fabric colour → print/text → seams, stitching, collar, buttons → light gradient and blurred creases → fabric grain (`feTurbulence` noise blended with `mix-blend-mode: overlay`; denim also gets a twill weave, satin a sheen). Because the light sits *on top of* the colour, any colour or print gets realistic shading for free, and the preview still updates instantly. Trade-off: it is stylised, not photographic; real photos would need a photographer and per-colour shots (or a photo-based "mask and recolour" approach).
- **Theme through design tokens.** The redesign from pastels to "Emerald & Saffron" was mostly a change to the CSS variables at the top of `styles.css`, because components refer to roles (`--brand`, `--accent`, `--accent-ink`) rather than raw colours. Every text/background pair was checked against WCAG AA (4.5:1); for example, white text on the bright orange measured only 3.05:1, so tags use a deeper `#b4480a` (5.4:1).
- **URL as state for filters and search.** Shareable and works with the Back button.
- **Bug found during testing:** `useEffect(() => window.scrollTo(0, 0))` implicitly *returned* `scrollTo`'s Promise, which React then tried to call as a cleanup function, crashing every in-app navigation. Fixed with a block body `{ … }`.
