import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Layout from '../components/layout/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import '../styles/products.css';



function ProductCard({ product, brandName }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageDialog = useRef(null);
  useEffect(() => setImageFailed(false), [product.image_url]);
  return (
    <article className="product-card">
      <div className="product-img">
        {product.image_url && !imageFailed
          ? <button type="button" className="product-image-button" aria-label={`Enlarge image of ${product.name}`} onClick={() => imageDialog.current?.showModal()}>
              <img src={product.image_url} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} />
              <span className="product-zoom-label">Enlarge image</span>
            </button>
          : <>
              <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Image unavailable</span>
            </>
        }
      </div>
      {product.image_url && !imageFailed && <dialog ref={imageDialog} className="product-image-dialog" aria-label={`Image of ${product.name}`} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="product-image-dialog-inner">
          <button type="button" className="product-dialog-close" onClick={() => imageDialog.current?.close()} aria-label="Close enlarged image">Close ×</button>
          <img src={product.image_url} alt={product.name} loading="lazy" />
          <p>{product.name}</p>
        </div>
      </dialog>}
      <div className="product-body">
        <div className="product-brand">{brandName || product.categories?.name || 'Diagnostic products'}</div>
        <h3 className="product-name"><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
        <div className="product-actions">
          <Link to={`/products/${product.id}`} className="btn btn-primary btn-sm">View Details</Link>
        </div>
      </div>
    </article>
  );
}

function CategoryRow({ name, products, brands }) {
  const track = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => setEdges({ left: element.scrollLeft > 2, right: element.scrollLeft + element.clientWidth < element.scrollWidth - 2 });
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => { element.removeEventListener('scroll', update); observer?.disconnect(); window.removeEventListener('resize', update); };
  }, [products.length, expanded]);
  const move = direction => {
    const element = track.current;
    const card = element?.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    element.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior });
  };
  return <section className="catalog-row" aria-label={name}>
    <div className="catalog-row-header">
      <div><h3>{name}</h3><span className="products-count">{products.length} product{products.length === 1 ? '' : 's'}</span></div>
      <div className="catalog-row-controls">
        {products.length > 1 && <button type="button" className="catalog-view-all" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? 'Swipe view' : 'View all'}</button>}
        {!expanded && (edges.left || edges.right) && <>
          <button type="button" className="catalog-arrow" aria-label={`Previous ${name} products`} disabled={!edges.left} onClick={() => move(-1)}>‹</button>
          <button type="button" className="catalog-arrow" aria-label={`Next ${name} products`} disabled={!edges.right} onClick={() => move(1)}>›</button>
        </>}
      </div>
    </div>
    <div ref={track} className={expanded ? 'products-grid' : 'catalog-track'} tabIndex={expanded ? undefined : 0} aria-label={`${name} products${expanded ? '' : ', scroll horizontally'}`}>
      {products.map(p => <ProductCard key={p.id} product={p} brandName={p.brand_name || brands[p.brand_id]} />)}
    </div>
  </section>;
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

  // Existing database category order is preserved; uncategorised products remain visible.
  const categoryGroups = new Map(categories.map(cat => [cat.name, []]));
  for (const product of filtered) {
    const name = product.categories?.name || 'Other products';
    if (!categoryGroups.has(name)) categoryGroups.set(name, []);
    categoryGroups.get(name).push(product);
  }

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
              <div className="catalog-rows">
                {[...categoryGroups].filter(([, items]) => items.length > 0).map(([name, items]) => (
                  <CategoryRow key={name} name={name} products={items} brands={brands} />
                ))}
              </div>
            )}
          </div>
        </section>
    </Layout>
  );
}
