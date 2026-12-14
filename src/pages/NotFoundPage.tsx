import { Link } from 'react-router';
import { PageTitle } from '../components/Layout';

export function NotFoundPage() {
  return (
    <section className="empty-state">
      <PageTitle title="Page not found" />
      <svg viewBox="0 0 120 80" aria-hidden="true" className="empty-art">
        <path d="M40 18l8-6h24l8 6 14 10-7 13-7-3v32H40V38l-7 3-7-13z" fill="#e8e1d3" stroke="#2f2a4a" strokeWidth="2" />
        <text x="60" y="56" textAnchor="middle" fontSize="18" fontWeight="700" fill="#2f2a4a">?</text>
      </svg>
      <h1>Page not found</h1>
      <p>We couldn’t find that page or product. It may have been moved, or the link might be mistyped.</p>
      <Link to="/shop" className="button">
        Back to the shop
      </Link>
    </section>
  );
}
