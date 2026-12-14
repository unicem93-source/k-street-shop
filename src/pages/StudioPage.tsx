import { Link } from 'react-router';
import { GarmentArt } from '../components/GarmentArt';
import { BrushIcon } from '../components/icons';
import { PageTitle } from '../components/Layout';
import { CATEGORIES, CUSTOM_TEE_ID, PRODUCTS, getProduct, type Product } from '../data/products';
import { customizableParts } from '../lib/customizer';
import { formatPrice } from '../lib/money';

/** The Customize studio: every product in one place, each opening its own customizer. */
export function StudioPage() {
  const blankTee = getProduct(CUSTOM_TEE_ID)!;
  return (
    <>
      <PageTitle title="Customize studio" />
      <header className="studio-head">
        <h1>Customize studio</h1>
        <p className="muted">
          Every piece in the shop can be made yours. Pick one, then change its colour, print and details. You see the
          price update as you go.
        </p>
      </header>

      <Link to={`/customize/${CUSTOM_TEE_ID}`} className="studio-feature" data-testid="studio-feature">
        <GarmentArt product={blankTee} config={{ colour: 'coral', design: 'y2k-sparkles', sleeve: 'half', text: 'MY ERA' }} />
        <span>
          <span className="eyebrow">Start from scratch</span>
          <strong>Design your own tee</strong>
          <span className="muted">Blank oversized tee: colour, sleeves, design and your own text. From {formatPrice(blankTee.pricePaise)}.</span>
          <span className="button button-accent">
            <BrushIcon /> Start designing
          </span>
        </span>
      </Link>

      {CATEGORIES.map((cat) => (
        <section key={cat.id} className="studio-section" aria-labelledby={`studio-${cat.id}`}>
          <h2 id={`studio-${cat.id}`}>{cat.label}</h2>
          <ul className="studio-grid">
            {PRODUCTS.filter((p) => p.category === cat.id && !p.isCustom).map((p) => (
              <li key={p.id}>
                <StudioCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function StudioCard({ product }: { product: Product }) {
  return (
    <Link to={`/customize/${product.id}`} className="studio-card" data-testid="studio-card">
      <GarmentArt product={product} className="product-art" />
      <span className="product-name">{product.name}</span>
      <span className="muted studio-parts">{customizableParts(product).join(' · ')}</span>
      <span className="studio-cta">
        <span className="product-price">From {formatPrice(product.pricePaise)}</span>
        <span className="studio-go">
          Customize <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}
