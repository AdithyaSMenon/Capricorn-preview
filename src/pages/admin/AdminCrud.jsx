import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import CatalogueEditor from './CatalogueEditor';
import { describeError, names } from '../../lib/catalogue';

async function fetchRows(table, columns = '*', order = 'name') {
  const { data, error } = await supabase.from(table).select(columns).order(order);
  if (error) throw error;
  return data;
}

export function Catalogue({ table, title, children }) {
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({});
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const [deleting, setDeleting] = useState(false);
  const request = useRef(0);
  const cancelRequest = useCallback(() => { request.current++; }, []);
  const product = table === 'products';
  const category = table === 'categories';

  const load = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setFailure('');
    try {
      const [rows, brands, categories] = product
        ? await Promise.all([
          fetchRows(table, '*, brands(name), categories(name)'),
          fetchRows('brands', 'id,name'),
          fetchRows('categories', 'id,name', 'sort_order')
        ])
        : [await fetchRows(table, '*', category ? 'sort_order' : 'name')];
      if (current === request.current) {
        setItems(rows);
        setOptions({ brands, categories });
      }
    } catch (err) {
      if (current === request.current) setFailure('Could not load ' + title.toLowerCase() + '. ' + describeError(err));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [table, title, category, product]);

  useEffect(() => {
    load();
    return cancelRequest;
  }, [load, cancelRequest]);

  const edit = item => { setNotice(''); setEditing(item); };
  const saved = name => { setEditing(null); setNotice(name + ' saved.'); load(); };
  async function remove(item) {
    const warning = product ? '' : ' Products using this ' + names[table].toLowerCase() + ' will lose the link.';
    if (!window.confirm('Delete “' + item.name + '”?' + warning)) return;
    setDeleting(true);
    setNotice('');
    try {
      const { error } = await supabase.from(table).delete().eq('id', item.id).select('id').single();
      if (error) throw error;
      setNotice(item.name + ' deleted.');
      load();
    } catch (err) {
      setFailure('Could not confirm deletion. ' + describeError(err));
    } finally { setDeleting(false); }
  }

  const matches = item => [item.name, item.brands?.name, item.categories?.name, item.brand_name]
    .filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase());

  function actions(item) {
    return <div className="ce-actions">
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => edit(item)} disabled={deleting}>Edit</button>
      <button type="button" className="ce-link ce-remove" onClick={() => remove(item)} disabled={deleting}>Delete</button>
    </div>;
  }

  return <section className="ce-list">
    <div className="ce-line ce-head">
      <h3>{title} {!loading && !failure && '(' + items.length + ')'}</h3>
      <button className="btn btn-primary btn-sm" disabled={loading || deleting || !!failure} onClick={() => edit({})}>+ Add {names[table]}</button>
    </div>
    {notice && <div role="status" className="ce-success">{notice}</div>}
    {loading ? <LoadingSpinner /> : failure ? <div role="alert" className="ce-error">{failure} <button className="ce-link" onClick={load}>Reload</button></div>
      : !items.length ? <p className="ce-empty">No {title.toLowerCase()} yet.</p> : <>
        <div className="ce-search">
          <input type="search" className="form-control" value={search} onChange={e => setSearch(e.target.value)}
            aria-label={'Search ' + title} placeholder={product ? 'Search by product, brand or category' : 'Search ' + title.toLowerCase()} />
        </div>
        {children ? children({ items, matches, actions }) : <>
          {!items.some(matches) && <p className="ce-empty">No matches. Try another name.</p>}
          {items.filter(matches).map(item => <article className="ce-row" key={item.id}>
            {category ? <div className="ce-order">{item.sort_order ?? 0}</div> : <BrandLogo key={item.logo_url} url={item.logo_url} />}
            <div className="ce-info"><strong>{item.name}</strong>
              <small>{category ? 'Sort order ' + (item.sort_order ?? 0) : item.description}</small>
            </div>
            {actions(item)}
          </article>)}
        </>}
      </>}
    {editing && <CatalogueEditor table={table} item={editing} options={options} saved={saved} close={() => setEditing(null)} />}
  </section>;
}

function BrandLogo({ url }) {
  const [failed, setFailed] = useState(false);
  return <div className="ce-thumb">
    {url && !failed ? <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} /> : failed ? 'Check logo' : 'No logo'}
  </div>;
}

export function AdminCategories() {
  return <Catalogue table="categories" title="Categories" />;
}

export function AdminBrands() {
  return <Catalogue table="brands" title="Brand Partners" />;
}

export function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('enquiries').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      setEnquiries(data || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="admin-table-wrap">
      <div className="admin-table-header">
        <h3>Enquiries ({enquiries.length})</h3>
      </div>
      {loading ? <LoadingSpinner /> : enquiries.length === 0 ? (
        <p style={{ padding: '2rem', color: 'var(--gray-400)', textAlign: 'center' }}>No enquiries yet.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr><th>Date</th><th>Name</th><th>Hospital/Lab</th><th>Phone</th><th>Email</th><th>Product Interest</th><th>Message</th></tr>
            </thead>
            <tbody>
              {enquiries.map(e => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(e.created_at).toLocaleDateString()}</td>
                  <td style={{ fontWeight: 600 }}>{e.name}</td>
                  <td>{e.hospital_lab_name || '—'}</td>
                  <td>{e.phone}</td>
                  <td>{e.email || '—'}</td>
                  <td>{e.product_of_interest || '—'}</td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.message || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
