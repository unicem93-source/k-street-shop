import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { GarmentArt } from '../components/GarmentArt';
import { BrushIcon } from '../components/icons';
import { PageTitle } from '../components/Layout';
import { SizePicker } from '../components/SizePicker';
import { CUSTOM_TEE_ID, categoryOf, getProduct, styleLabel, type Product, type Size } from '../data/products';
import { MAX_QTY } from '../lib/cart';
import { colourOptions, customizableParts } from '../lib/customizer';
import { formatPrice } from '../lib/money';
import { useCart } from '../state/CartContext';
import { NotFoundPage } from './NotFoundPage';

export function ProductPage() {
  const { id = '' } = useParams();
  const product = getProduct(id);

  if (!product) return <NotFoundPage />;
  if (product.isCustom) return <Navigate to={`/customize/${CUSTOM_TEE_ID}`} replace />;
  // key={id} resets the size choice when moving between products.
  return <ProductDetails key={product.id} product={product} />;
}

function ProductDetails({ product }: { product: Product }) {
  const { add } = useCart();
  const [size, setSize] = useState<Size | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const category = categoryOf(product.category);

  const handleAdd = () => {
    if (!size) {
      setError('Please choose a size.');
      setStatus('');
      return;
    }
    const capped = add({ productId: product.id, size });
    setStatus(
      capped
        ? `You already have the maximum of ${MAX_QTY} of this item (size ${size}) in your cart.`
        : `Added ${product.name} (size ${size}) to your cart.`,
    );
  };

  return (
    <article className="product-detail">
      <PageTitle title={product.name} />
      <div className="product-detail-art">
        <GarmentArt product={product} />
        {product.isNew && <span className="tag">New</span>}
      </div>
      <div className="product-detail-info">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link to="/">Home</Link> / <Link to={`/shop?category=${category.id}`}>{category.label}</Link> /{' '}
          <Link to={`/shop?category=${category.id}&style=${product.style}`}>
            {styleLabel(product.category, product.style)}
          </Link>
        </nav>
        <h1>{product.name}</h1>
        <p className="price-large" data-testid="product-detail-price">
          {formatPrice(product.pricePaise)}
        </p>

        <section className="make-it-yours" aria-labelledby="make-it-yours" data-testid="make-it-yours">
          <div>
            <h2 id="make-it-yours">Make it yours</h2>
            <p>
              Change the {customizableParts(product).join(', ').toLowerCase()}. Customized from{' '}
              {formatPrice(product.pricePaise)}.
            </p>
            <div className="swatch-row" aria-hidden="true">
              {colourOptions(product).map((c) => (
                <span key={c.id} className="swatch swatch-small" style={{ background: c.hex }} />
              ))}
            </div>
          </div>
          <Link to={`/customize/${product.id}`} className="button button-accent">
            <BrushIcon />
            Customize this
          </Link>
        </section>

        <p>{product.description}</p>
        <ul className="details-list">
          {product.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
          {product.colourName && <li>Colour: {product.colourName}</li>}
        </ul>

        <SizePicker
          value={size}
          onChange={(s) => {
            setSize(s);
            setError('');
          }}
          error={error}
        />

        {/* On phones this bar sticks to the bottom of the screen, so both actions are always in reach. */}
        <div className="product-actions" data-testid="product-actions">
          <button type="button" className="button" onClick={handleAdd}>
            Add to cart
          </button>
          <Link to={`/customize/${product.id}`} className="button button-secondary mobile-only">
            Customize
          </Link>
        </div>
        <p className="status" role="status" data-testid="add-status">
          {status}
          {status && (
            <>
              {' '}
              <Link to="/cart">View cart</Link>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
