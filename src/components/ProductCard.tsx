import { Link } from 'react-router';
import { CUSTOM_TEE_ID, styleLabel, type Product } from '../data/products';
import { formatPrice } from '../lib/money';
import { GarmentArt } from './GarmentArt';
import { BrushIcon } from './icons';

export function ProductCard({ product }: { product: Product }) {
  const href = product.isCustom ? `/customize/${CUSTOM_TEE_ID}` : `/product/${product.id}`;
  return (
    <Link
      to={href}
      className="product-card"
      data-testid="product-card"
      data-category={product.category}
      data-style={product.style}
    >
      <div className="product-art-wrap">
        <GarmentArt product={product} className="product-art" />
        {product.isNew && <span className="tag">New</span>}
      </div>
      <span className="product-meta">{styleLabel(product.category, product.style)}</span>
      <span className="product-name">{product.name}</span>
      <span className="product-price" data-testid="product-price" data-price={product.pricePaise}>
        {product.isCustom ? `From ${formatPrice(product.pricePaise)}` : formatPrice(product.pricePaise)}
      </span>
      <span className="custom-pill" data-testid="customizable-tag">
        <BrushIcon />
        {product.isCustom ? 'Design from scratch' : 'Customizable'}
      </span>
    </Link>
  );
}
