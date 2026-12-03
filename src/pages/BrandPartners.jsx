import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Layout from '../components/layout/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import '../styles/pages.css';

function BrandCard({ brand }) {
  return (
    <div className="brand-card-full">
      {brand.logo_url && <div className="brand-logo-placeholder">
        <img src={brand.logo_url} alt="" loading="lazy" onError={e => { e.currentTarget.parentElement.hidden = true; }} />
      </div>}
      <div className="brand-info">
        <h3>{brand.name}</h3>
        <p>{brand.description || 'Diagnostic products and solutions.'}</p>
      </div>
    </div>
  );
}

export default function BrandPartners() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    supabase.from('brands').select('*').order('name').then(({ data, error }) => {
      setError(Boolean(error));
      setBrands(error ? [] : (data || []));
      setLoading(false);
    }, () => { setError(true); setLoading(false); });
  }, []);

  const filtered = brands.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      {/* Hero */}
      <section className="brands-hero">
        <div className="container">
          <span className="section-label" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>Partners</span>
          <h1>Our Brand Partners</h1>
          <p>Explore our diagnostic brand portfolio</p>
        </div>
      </section>

      {/* Search */}
      <div className="brands-search-bar">
        <div className="container">
          <div style={{ position: 'relative', maxWidth: 480 }}>
            <svg style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }}
              width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              id="brand-search" aria-label="Search brand partners"
              className="form-control"
              style={{ paddingLeft: '2.75rem', background: 'var(--gray-50)' }}
              type="text"
              placeholder="Search brand partners..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Brands Grid */}
      <section className="section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.375rem' }}>All Brand Partners</h2>
            <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>{filtered.length} partner{filtered.length !== 1 ? 's' : ''}</span>
          </div>

          {loading ? <LoadingSpinner /> : error ? <div className="empty-state" role="alert"><h3>Unable to load brands</h3><p>Please refresh the page and try again.</p></div> : filtered.length === 0 ? (
            <div className="empty-state">
              <h3>{search ? "No matching brands" : "No brands listed yet"}</h3>
              <p>{search ? "Try a different search term." : "Contact us for information about available brands."}</p>
            </div>
          ) : (
            <div className="brands-grid-full">
              {filtered.map(b => <BrandCard key={b.id} brand={b} />)}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
