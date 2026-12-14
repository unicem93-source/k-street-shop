import { getProduct } from '../data/products';
import { lineTotal, unitPrice, type CartLine } from '../lib/cart';
import { describeCustom } from '../lib/customizer';
import { formatPrice } from '../lib/money';
import { GarmentArt } from './GarmentArt';

/** Picture + name + options of a cart line. Used in the cart, checkout, confirmation and order history. */
export function LineItemInfo({ line }: { line: CartLine }) {
  const product = getProduct(line.productId)!;
  return (
    <div className="line-info">
      <div className="line-thumb">
        <GarmentArt product={product} config={line.custom} />
      </div>
      <div>
        <p className="line-name">{product.name}</p>
        <p className="line-options">
          Size {line.size}
          {line.custom && <> · Customized: {describeCustom(product, line.custom)}</>}
        </p>
        <p className="line-unit">{formatPrice(unitPrice(line))} each</p>
      </div>
    </div>
  );
}

/** Compact read-only list. */
export function LineItemList({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="mini-lines">
      {lines.map((line, i) => (
        <li key={i}>
          <LineItemInfo line={line} />
          <span className="mini-qty">× {line.quantity}</span>
          <span className="mini-total">{formatPrice(lineTotal(line))}</span>
        </li>
      ))}
    </ul>
  );
}
