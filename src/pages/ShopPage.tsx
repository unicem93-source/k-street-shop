import { Link, useSearchParams } from 'react-router';
import { PageTitle } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { CATEGORIES, PRODUCTS, categoryOf, styleLabel, type Category, type Style } from '../data/products';

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
] as const;
type SortId = (typeof SORTS)[number]['id'];

const isCategory = (v: string | null): v is Category => CATEGORIES.some((c) => c.id === v);
const isSort = (v: string | null): v is SortId => SORTS.some((s) => s.id === v);

export function ShopPage() {
  // The URL is the single source of truth: /shop?category=skirts&style=pleated&sort=price-asc&q=denim
  const [params, setParams] = useSearchParams();
  const rawCategory = params.get('category');
  const category: Category | 'all' = isCategory(rawCategory) ? rawCategory : 'all';
  const styles = category === 'all' ? [] : categoryOf(category).styles.filter((s) => s.id !== 'custom');
  const rawStyle = params.get('style');
  const style: Style | 'all' = styles.some((s) => s.id === rawStyle) ? (rawStyle as Style) : 'all';
  const rawSort = params.get('sort');
  const sort: SortId = isSort(rawSort) ? rawSort : 'featured';
  const query = (params.get('q') ?? '').trim();

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = PRODUCTS.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (style === 'all' || p.style === style) &&
      words.every((w) => `${p.name} ${categoryOf(p.category).label} ${styleLabel(p.category, p.style)}`.toLowerCase().includes(w)),
  );
  if (sort === 'price-asc') visible.sort((a, b) => a.pricePaise - b.pricePaise);
  if (sort === 'price-desc') visible.sort((a, b) => b.pricePaise - a.pricePaise);

  const heading = query
    ? `Results for “${query}”`
    : category === 'all'
      ? 'All products'
      : style === 'all'
        ? categoryOf(category).label
        : `${categoryOf(category).label}: ${styleLabel(category, style)}`;

  return (
    <>
      <PageTitle title={heading} />
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link>
        {category !== 'all' && (
          <>
            {' '}
            / <Link to={`/shop?category=${category}`}>{categoryOf(category).label}</Link>
          </>
        )}
      </nav>
      <h1>{heading}</h1>
      {query && (
        <p>
          <Link to="/shop" data-testid="clear-search">
            Clear search
          </Link>
        </p>
      )}

      <div className="toolbar">
        <div className="filter-group" role="group" aria-label="Filter by category">
          {[{ id: 'all', label: 'All' }, ...CATEGORIES].map((c) => (
            <button
              key={c.id}
              type="button"
              className="filter-chip"
              aria-pressed={category === c.id}
              onClick={() => update({ category: c.id === 'all' ? null : c.id, style: null })}
            >
              {c.label}
            </button>
          ))}
        </div>
        <label className="sort-control">
          <span>Sort by</span>
          <select value={sort} onChange={(e) => update({ sort: e.target.value === 'featured' ? null : e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {styles.length > 0 && (
        <div className="filter-group sub-filters" role="group" aria-label="Filter by style">
          {[{ id: 'all', label: 'All styles' }, ...styles].map((s) => (
            <button
              key={s.id}
              type="button"
              className="filter-chip filter-chip-small"
              aria-pressed={style === s.id}
              onClick={() => update({ style: s.id === 'all' ? null : s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      <p className="result-count" aria-live="polite" data-testid="result-count">
        {visible.length} {visible.length === 1 ? 'item' : 'items'}
      </p>

      {visible.length === 0 ? (
        <div className="empty-state">
          <h2>No matches</h2>
          <p>Try another word, like “tee”, “pleated” or “denim”.</p>
          <Link to="/shop" className="button">
            See all products
          </Link>
        </div>
      ) : (
        <ul className="product-grid">
          {visible.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
