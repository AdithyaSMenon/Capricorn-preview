import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Layout from '../components/layout/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import '../styles/products.css';

// The current schema uses UUID product identifiers and a single description field.
export default function ProductDetails() {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, status: 'loading', product: null });
  const [failedImage, setFailedImage] = useState(null);
  const dialog = useRef(null);
  const product = result.id === id ? result.product : null;
  const status = result.id === id ? result.status : 'loading';

  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    setFailedImage(null);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '')) {
      setResult({ id, status: 'missing', product: null });
      return;
    }
    async function load() {
      try {
        const { data, error } = await supabase.from('products')
          .select('*, categories(name), brands(name)')
          .eq('id', id).maybeSingle();
        if (!active) return;
        setResult({ id, status: error ? 'error' : data ? 'ready' : 'missing', product: error ? null : data });
      } catch {
        if (active) setResult({ id, status: 'error', product: null });
      }
    }
    load();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    const previous = document.title;
    if (product) document.title = `${product.name} | Capricorn Diagnostics`;
    return () => { document.title = previous; };
  }, [product]);

  const imageAvailable = product?.image_url && failedImage !== product.image_url;
  return (
    <Layout>
      <section className="product-detail-section">
        <div className="container">
          <nav className="product-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">/</span>
            <Link to="/products">Products</Link>
            {product?.categories?.name && <><span aria-hidden="true">/</span><Link to={`/products?${new URLSearchParams({ category: product.categories.name })}`}>{product.categories.name}</Link></>}
            {product && <><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span></>}
          </nav>
          {status === 'loading' ? <LoadingSpinner /> : status !== 'ready' ? (
            <div className="empty-state">
              <h1>{status === 'missing' ? 'Product not found' : 'Product information unavailable'}</h1>
              <p>{status === 'missing' ? 'This product may have been removed from the catalogue.' : 'Please try again later or contact us for product information.'}</p>
              <Link to="/products" className="btn btn-primary">Browse products</Link>
            </div>
          ) : (
            <article className="product-detail-grid">
              <div className="product-detail-media">
                {imageAvailable ? <>
                  <button type="button" className="product-detail-image" onClick={() => dialog.current?.showModal()} aria-label={`Enlarge image of ${product.name}`}>
                    <img src={product.image_url} alt={product.name} onError={() => setFailedImage(product.image_url)} />
                  </button>
                  <button type="button" className="product-detail-zoom" onClick={() => dialog.current?.showModal()}>Enlarge product image</button>
                  <dialog ref={dialog} className="product-image-dialog" aria-label={`Image of ${product.name}`} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
                    <div className="product-image-dialog-inner">
                      <button type="button" className="product-dialog-close" onClick={() => dialog.current?.close()}>Close ×</button>
                      <img src={product.image_url} alt={product.name} />
                      <a href={product.image_url} target="_blank" rel="noopener noreferrer">Open original image</a>
                    </div>
                  </dialog>
                </> : <div className="product-detail-placeholder">Product image unavailable</div>}
              </div>
              <div className="product-detail-info">
                <span className="product-brand">{product.categories?.name || 'Diagnostic products'}</span>
                <h1>{product.name}</h1>
                {(product.brands?.name || product.brand_name) && <p className="product-detail-brand">Brand: {product.brands?.name || product.brand_name}</p>}
                <div className="product-detail-description">
                  <h2>Product information</h2>
                  <p>{product.description?.trim() || 'Contact us for product details and technical specifications.'}</p>
                </div>
                <div className="product-detail-actions">
                  <Link className="btn btn-primary" to={`/contact?${new URLSearchParams({ product: product.name })}`}>Enquire Now</Link>
                  {product.brochure_url && <a className="btn btn-ghost" href={product.brochure_url} target="_blank" rel="noopener noreferrer">View / download brochure</a>}
                </div>
                <Link className="product-detail-back" to="/products">← Back to products</Link>
              </div>
            </article>
          )}
        </div>
      </section>
    </Layout>
  );
}
