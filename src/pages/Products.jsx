import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Layout from '../components/layout/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import '../styles/products.css';



function ProductCard({ product, brandName }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [product.image_url]);
  return (
    <article className="product-card">
      <div className="product-img">
        {product.image_url && !imageFailed
          ? <img src={product.image_url} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} />
          : <>
              <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Image unavailable</span>
            </>
        }
      </div>
      <div className="product-body">
        <div className="product-brand">{brandName || product.categories?.name || 'Diagnostic products'}</div>
        <h3 className="product-name">{product.name}</h3>
        {product.description && <p className="product-desc">{product.description}</p>}
        <div className="product-actions">
          {product.brochure_url
            ? <a href={product.brochure_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" download>
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Brochure
              </a>
            : null
          }
          <Link to="/contact" className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>Enquire</Link>
        </div>
      </div>
    </article>
  );
}

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts]     = useState([]);
  const [brands, setBrands]         = useState({});
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');

  const selectedCat = searchParams.get('category') || '';

  useEffect(() => {
    Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('brands').select('id,name'),
    ]).then(([catRes, brandRes]) => {
      if (catRes.data) setCategories(catRes.data);
      if (brandRes.data) {
        const map = {};
        brandRes.data.forEach(b => { map[b.id] = b.name; });
        setBrands(map);
      }
    });
  }, []);

  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.from('products').select('*, categories(name)').order('name').then(({data, error}) => {
      if (!active) return;
      setProducts(data || []); setLoadError(Boolean(error)); setLoading(false);
    }).catch(() => { if (active) { setLoadError(true); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const setCategory = (name) => {
    if (name) setSearchParams({ category: name });
    else setSearchParams({});
  };

  const filtered = products.filter(p => {
    const catMatch = !selectedCat || (p.categories && p.categories.name === selectedCat);
    const searchMatch = !search || [p.name, p.description, p.brand_name, brands[p.brand_id], p.categories?.name].filter(Boolean).join(" ").toLowerCase().includes(search.trim().toLowerCase());
    return catMatch && searchMatch;
  });

  return (
    <Layout>
      {/* Hero */}
      <section className="products-hero">
        <div className="container">
          <span className="section-label" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>Products</span>
          <h1>Our Product Portfolio</h1>
          <p>Quality diagnostic products across all major laboratory specialties</p>
        </div>
      </section>

      {/* Toolbar */}
      <div className="products-toolbar">
        <div className="container">
          <div className="toolbar-inner">
            <div className="catalog-field">
              <label htmlFor="product-search">Search products</label>
              <div className="search-input-wrap">
                <svg className="search-icon" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input id="product-search" className="form-control search-input" type="search" placeholder="Product name, brand or keyword" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="catalog-field catalog-category">
              <label htmlFor="product-category">Category</label>
              <select id="product-category" className="form-control" value={selectedCat} onChange={e => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {selectedCat && !categories.some(cat => cat.name === selectedCat) && <option value={selectedCat}>{selectedCat}</option>}
                {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
              </select>
            </div>
            {(selectedCat || search) && <button type="button" className="btn btn-ghost catalog-reset" onClick={() => { setSearch(''); setCategory(''); }}>Clear filters</button>}
          </div>
        </div>
      </div>

      {/* Products Grid */}
        <section className="products-section">
          <div className="container">
            <div className="products-section-header">
              <h2>{selectedCat || (search ? 'Search Results' : 'All Products')}</h2>
              <span className="products-count" aria-live="polite">{loading || loadError ? "" : filtered.length}{!loading && !loadError && ` product${filtered.length !== 1 ? "s" : ""}`}</span>
            </div>

            {loading ? <LoadingSpinner /> : loadError ? <div className="empty-state"><h3>Catalogue temporarily unavailable</h3><p>Please try again later or contact us for product information.</p></div> : filtered.length === 0 ? (
              <div className="empty-state">
                <svg width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <h3>{search.trim() || selectedCat ? 'No matching products' : 'Our catalogue is being updated'}</h3>
                <p>{search.trim() || selectedCat ? 'Try a different keyword or category.' : 'Contact us for information about available products.'}</p>
                {search.trim() || selectedCat ? <button type="button" className="btn btn-primary" onClick={() => { setSearch(''); setCategory(''); }}>View all products</button> : <Link className="btn btn-primary" to="/contact">Contact us</Link>}
              </div>
            ) : (
              <div className="products-grid">
                {filtered.map(p => (
                  <ProductCard key={p.id} product={p} brandName={p.brand_name || brands[p.brand_id]} />
                ))}
              </div>
            )}
          </div>
        </section>
    </Layout>
  );
}
