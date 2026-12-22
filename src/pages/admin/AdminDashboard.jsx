import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { receivedAt, statuses } from '../../lib/enquiries';
import '../../styles/enquiries.css';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function AdminDashboard() {
  const [counts, setCounts] = useState({ products: 0, categories: 0, brands: 0, enquiries: 0 });
  const [enquiries, setEnquiries] = useState([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('categories').select('*', { count: 'exact', head: true }),
      supabase.from('brands').select('*', { count: 'exact', head: true }),
      supabase.from('enquiries').select('*', { count: 'exact' }).order('created_at', { ascending: false, nullsFirst: false }).order('id', { ascending: false }).limit(5),
    ]).then(([p, c, b, recentE]) => {
      setCounts({
        products: p.count ?? '—',
        categories: c.count ?? '—',
        brands: b.count ?? '—',
        enquiries: recentE.count ?? '—',
      });
      setFailed(Boolean(recentE.error));
      if (recentE.data) setEnquiries(recentE.data);
    }).catch(() => {
      setFailed(true);
      setCounts({ products: '—', categories: '—', brands: '—', enquiries: '—' });
    }).finally(() => setLoading(false));
  }, []);

  const STAT_CARDS = [
    { label: 'Products',    value: counts.products,    color: '#1a56db', bg: '#ebf0ff', icon: '📦' },
    { label: 'Categories',  value: counts.categories,  color: '#0d9488', bg: '#e6f7f6', icon: '🗂️' },
    { label: 'Brands',      value: counts.brands,      color: '#7c3aed', bg: '#ede9fe', icon: '🏷️' },
    { label: 'Enquiries',   value: counts.enquiries,   color: '#d97706', bg: '#fef3c7', icon: '💬' },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.375rem', marginBottom: '0.25rem' }}>Welcome back</h2>
        <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Here's a quick overview of your website content.</p>
      </div>

      {/* Stat Cards */}
      <div className="admin-stat-cards">
        {STAT_CARDS.map((c, i) => (
          <div key={i} className="admin-stat-card">
            <div className="admin-stat-card-info">
              <h4 style={{ color: c.color }}>{c.value}</h4>
              <p>{c.label}</p>
            </div>
            <div className="admin-stat-card-icon" style={{ background: c.bg, color: c.color, fontSize: '1.5rem' }}>
              {c.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h3 style={{ fontSize: '1.0625rem', marginBottom: '0.875rem' }}>Quick Actions</h3>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/admin/products" className="btn btn-primary btn-sm">+ Add Product</Link>
          <Link to="/admin/categories" className="btn btn-outline btn-sm">+ Add Category</Link>
          <Link to="/admin/brands" className="btn btn-outline btn-sm">+ Add Brand</Link>
          <Link to="/admin/company" className="btn btn-ghost btn-sm">Edit Company Info</Link>
        </div>
      </div>

      {/* Recent Enquiries */}
      <div className="admin-table-wrap">
        <div className="admin-table-header">
          <h3>Recent Enquiries</h3>
          <Link to="/admin/enquiries" className="btn btn-ghost btn-sm">Open inbox</Link>
        </div>
        {failed ? <p className="eq-error" role="alert">Could not load enquiries. Open the inbox to retry.</p>
          : !enquiries.length ? <p className="eq-empty">No enquiries yet.</p>
          : enquiries.map(item => (
            <Link key={item.id} className="eq-recent" to="/admin/enquiries" state={{ enquiryId: item.id }}>
              <strong>{item.name}</strong>
              <span>{item.product_of_interest || 'General enquiry'}</span>
              {item.status && <span className={'eq-tag eq-' + item.status}>{statuses[item.status]}</span>}
              <small>{receivedAt(item.created_at)} IST</small>
            </Link>
          ))}
      </div>
    </div>
  );
}
