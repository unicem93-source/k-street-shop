import { Link } from 'react-router';
import { BRAND_NAME } from '../brand';
import { GarmentArt } from '../components/GarmentArt';
import { PageTitle, styleHref } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { CATEGORIES, CUSTOM_TEE_ID, PRODUCTS, getProduct } from '../data/products';
import { FREE_SHIPPING_THRESHOLD } from '../lib/cart';
import { formatPrice } from '../lib/money';

export function HomePage() {
  const heroTee = getProduct('varsity-07-tee')!;
  const heroSkirt = getProduct('pleated-tennis-midi')!;
  const blankTee = getProduct(CUSTOM_TEE_ID)!;
  const newArrivals = PRODUCTS.filter((p) => p.isNew);

  return (
    <>
      <PageTitle title="Home" />

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">2027 drop · K-street edit</p>
          <h1>
            Seoul-street style,
            <br />
            made yours.
          </h1>
          <p className="lead">
            Oversized tees, baby tees and knee-length midi skirts, and every piece can be customized in seconds at{' '}
            {BRAND_NAME}.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="button button-accent">
              Shop the drop
            </Link>
            <Link to="/customize" className="button button-secondary">
              Customize anything
            </Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-blob" />
          <GarmentArt product={heroTee} className="hero-tee" />
          <GarmentArt product={heroSkirt} className="hero-skirt" />
        </div>
      </section>

      <ul className="perks" aria-label="Why shop with us">
        <li>
          <strong>Free shipping</strong>
          <span>on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)}</span>
        </li>
        <li>
          <strong>Customize anything</strong>
          <span>colours, prints, hems and text</span>
        </li>
        <li>
          <strong>Under ₹700</strong>
          <span>even fully customized</span>
        </li>
      </ul>

      <section aria-labelledby="categories-heading" className="section">
        <h2 id="categories-heading">Shop by category</h2>
        <ul className="category-grid">
          {CATEGORIES.map((cat) => {
            const sample = PRODUCTS.find((p) => p.category === cat.id && !p.isCustom)!;
            return (
              <li key={cat.id} className="category-tile">
                <Link to={`/shop?category=${cat.id}`} className="category-main">
                  <GarmentArt product={sample} className="category-art" />
                  <span className="category-name">{cat.label}</span>
                </Link>
                <ul className="style-links">
                  {cat.styles.map((s) => (
                    <li key={s.id}>
                      <Link to={styleHref(cat.id, s.id)}>{s.label}</Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="new-heading" className="section">
        <div className="section-head">
          <h2 id="new-heading">New arrivals</h2>
          <Link to="/shop">View all</Link>
        </div>
        <ul className="product-row">
          {newArrivals.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </section>

      <section className="promo" aria-labelledby="promo-heading">
        <div>
          <p className="eyebrow">Customize studio</p>
          <h2 id="promo-heading">Your style, your rules.</h2>
          <p>
            Recolour any tee or midi skirt, add a K-street print like ribbons, cherries or Y2K sparkles, choose a lace or
            ruffle hem, or put your own text on a tee.
          </p>
          <div className="hero-actions">
            <Link to="/customize" className="button">
              Open the studio
            </Link>
            <Link to={`/customize/${CUSTOM_TEE_ID}`} className="button button-secondary">
              Design a tee from {formatPrice(blankTee.pricePaise)}
            </Link>
          </div>
        </div>
        <GarmentArt
          product={blankTee}
          config={{ colour: 'black', design: 'y2k-sparkles', sleeve: 'half', text: 'MY ERA' }}
          className="promo-art"
        />
      </section>
    </>
  );
}
