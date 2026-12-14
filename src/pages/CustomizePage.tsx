import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { DesignSwatch } from '../components/designs';
import { GarmentArt } from '../components/GarmentArt';
import { PageTitle } from '../components/Layout';
import { SizePicker } from '../components/SizePicker';
import { getProduct, type Product, type Size } from '../data/products';
import { MAX_QTY } from '../lib/cart';
import {
  DESIGNS,
  HEMS,
  PREMIUM_COLOUR_PRICE,
  PRINT_STYLES,
  WAISTS,
  SLEEVES,
  TEXT_MAX_LENGTH,
  TEXT_PRICE,
  colourOptions,
  customPrice,
  defaultConfig,
  hasDisallowedChars,
  isTee,
  priceBreakdown,
  sanitizeTextInput,
  type CustomConfig,
} from '../lib/customizer';
import { formatPrice } from '../lib/money';
import { useCart } from '../state/CartContext';
import { NotFoundPage } from './NotFoundPage';

/** "+₹20" for extras, "Included" for free options. */
const extra = (paise: number) => (paise > 0 ? `+${formatPrice(paise)}` : 'Included');

export function CustomizePage() {
  const { id = '' } = useParams();
  const product = getProduct(id);
  if (!product) return <NotFoundPage />;
  // key resets all choices when switching products.
  return <Customizer key={product.id} product={product} />;
}

function Customizer({ product }: { product: Product }) {
  const { add } = useCart();
  const tee = isTee(product);
  // The ONE piece of state. Preview, price and breakdown are all derived from it.
  const [config, setConfig] = useState<CustomConfig>(() => defaultConfig(product));
  const [size, setSize] = useState<Size | null>(null);
  const [sizeError, setSizeError] = useState('');
  const [charWarning, setCharWarning] = useState(false);
  const [status, setStatus] = useState('');

  const update = <K extends keyof CustomConfig>(key: K, value: CustomConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setStatus('');
  };

  const handleAdd = () => {
    if (!size) {
      setSizeError('Please choose a size.');
      return;
    }
    const capped = add({ productId: product.id, size, custom: config });
    setStatus(
      capped
        ? `You already have the maximum of ${MAX_QTY} of this exact design in your cart.`
        : `Added your customized ${product.name} (size ${size}) to your cart.`,
    );
  };

  return (
    <>
      <PageTitle title={`Customize ${product.name}`} />
      <h1>{product.isCustom ? 'Design your own tee' : `Customize: ${product.name}`}</h1>
      <p className="muted customizing-note">
        {product.isCustom
          ? 'Start from a blank oversized tee. '
          : tee
            ? 'Change the colour, sleeves and design, and add your own text. '
            : 'Change the colour and print, then style the hem and waist (style options are free). '}
        {!product.isCustom && (
          <>
            <Link to={`/product/${product.id}`}>Back to product</Link>
            {' · '}
          </>
        )}
        <Link to="/customize">Customize something else</Link>
      </p>

      <div className="customizer">
        <div className="customizer-preview">
          <GarmentArt product={product} config={config} preview className="garment-preview" />
        </div>

        <div className="customizer-options">
          <OptionGroup legend="Colour">
            {colourOptions(product).map((c) => (
              <OptionCard
                key={c.id}
                name="colour"
                checked={config.colour === c.id}
                onChange={() => update('colour', c.id)}
                label={c.label}
                price={extra(c.premium ? PREMIUM_COLOUR_PRICE : 0)}
                visual={<span className="swatch" style={{ background: c.hex }} />}
              />
            ))}
          </OptionGroup>

          {tee && (
            <OptionGroup legend="Sleeve style">
              {SLEEVES.map((s) => (
                <OptionCard
                  key={s.id}
                  name="sleeve"
                  checked={config.sleeve === s.id}
                  onChange={() => update('sleeve', s.id)}
                  label={s.label}
                  price={extra(s.pricePaise)}
                />
              ))}
            </OptionGroup>
          )}

          <OptionGroup legend={tee ? 'Design' : 'Print pattern'}>
            {DESIGNS.map((d) => (
              <OptionCard
                key={d.id}
                name="design"
                checked={config.design === d.id}
                onChange={() => update('design', d.id)}
                label={d.label}
                price={extra(d.pricePaise)}
                visual={<DesignSwatch id={d.id} />}
              />
            ))}
          </OptionGroup>

          {!tee && (
            <>
              <OptionGroup
                legend="Print layout"
                disabled={config.design === 'none'}
                hint={config.design === 'none' ? 'Choose a print pattern to place it.' : undefined}
              >
                {PRINT_STYLES.map((p) => (
                  <OptionCard
                    key={p.id}
                    name="printStyle"
                    checked={config.printStyle === p.id}
                    onChange={() => update('printStyle', p.id)}
                    label={p.label}
                    price={extra(0)}
                  />
                ))}
              </OptionGroup>
              <OptionGroup legend="Hem detail">
                {HEMS.map((h) => (
                  <OptionCard
                    key={h.id}
                    name="hem"
                    checked={config.hem === h.id}
                    onChange={() => update('hem', h.id)}
                    label={h.label}
                    price={extra(0)}
                  />
                ))}
              </OptionGroup>
              <OptionGroup legend="Waist detail">
                {WAISTS.map((w) => (
                  <OptionCard
                    key={w.id}
                    name="waist"
                    checked={config.waist === w.id}
                    onChange={() => update('waist', w.id)}
                    label={w.label}
                    price={extra(0)}
                  />
                ))}
              </OptionGroup>
            </>
          )}

          {tee && (
            <div className="option-group">
              <label htmlFor="custom-text" className="legend-like">
                Custom text <span className="muted">(optional, {extra(TEXT_PRICE)})</span>
              </label>
              <div className="text-input-row">
                <input
                  id="custom-text"
                  type="text"
                  value={config.text ?? ''}
                  maxLength={TEXT_MAX_LENGTH}
                  autoComplete="off"
                  placeholder="e.g. MY ERA"
                  aria-describedby="text-help text-counter"
                  onChange={(e) => {
                    setCharWarning(hasDisallowedChars(e.target.value));
                    update('text', sanitizeTextInput(e.target.value));
                  }}
                />
                <span id="text-counter" className="counter" data-testid="text-counter">
                  {(config.text ?? '').length}/{TEXT_MAX_LENGTH}
                </span>
              </div>
              <p id="text-help" className={charWarning ? 'field-error' : 'hint'} aria-live="polite">
                {charWarning
                  ? "That character isn't allowed. Use letters, numbers, spaces and . , ! ? ' - &"
                  : `Up to ${TEXT_MAX_LENGTH} characters: letters, numbers, spaces and . , ! ? ' - &`}
              </p>
            </div>
          )}

          <SizePicker
            value={size}
            onChange={(s) => {
              setSize(s);
              setSizeError('');
            }}
            error={sizeError}
          />

          <div className="price-panel">
            <dl className="breakdown" data-testid="price-breakdown">
              {priceBreakdown(product, config).map((line) => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>{formatPrice(line.pricePaise)}</dd>
                </div>
              ))}
            </dl>
            <p className="price-total">
              <span>Total</span>
              <strong data-testid="custom-price" aria-live="polite">
                {formatPrice(customPrice(product, config))}
              </strong>
            </p>
            <button type="button" className="button button-wide" onClick={handleAdd}>
              Add to cart
            </button>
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
        </div>
      </div>
    </>
  );
}

interface OptionGroupProps {
  legend: string;
  children: ReactNode;
  disabled?: boolean;
  hint?: string;
}

function OptionGroup({ legend, children, disabled, hint }: OptionGroupProps) {
  return (
    <fieldset className="option-group" disabled={disabled}>
      <legend>{legend}</legend>
      {hint && <p className="hint option-hint">{hint}</p>}
      <div className="option-grid">{children}</div>
    </fieldset>
  );
}

interface OptionCardProps {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  price: string;
  visual?: ReactNode;
}

/** A radio button styled as a card. The real input covers the card invisibly. */
function OptionCard({ name, checked, onChange, label, price, visual }: OptionCardProps) {
  return (
    <label className="option-card">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      {visual}
      <span className="option-label">{label}</span>
      <span className="option-price">{price}</span>
    </label>
  );
}
