import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { dialNumber, receivedAt, statuses, whatsappNumber } from '../../lib/enquiries';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import '../../styles/enquiries.css';

const fields = ['name', 'company', 'hospital_lab_name', 'email', 'phone', 'product_of_interest', 'message'];
const columns = ['id', 'created_at', ...fields].join(',');
const filters = { all: 'All', ...statuses };
const pageSize = 12;

async function readInbox(signal) {
  const rows = new Map();
  let tracking = true;
  let offset = 0;
  // Batch reads to include older messages even when the API caps the response size.
  while (!signal.aborted) {
    const { data, count, error } = await supabase.from('enquiries')
      .select(tracking ? columns + ',status' : columns, { count: 'exact' })
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
      .range(offset, offset + 249).abortSignal(signal);
    if (tracking && !offset && ['42703', 'PGRST204'].includes(error?.code)) {
      tracking = false;
      continue;
    }
    if (error || !data) throw error || new Error('Inbox unavailable');
    for (const item of data) rows.set(item.id, item);
    offset += data.length;
    if (!data.length || offset >= count) break;
  }
  return { items: [...rows.values()], tracking };
}

function Details({ item, tracking, saving, onChange, feedback }) {
  const phone = dialNumber(item.phone);
  const whatsapp = whatsappNumber(phone);
  const email = item.email?.trim();
  const canEmail = /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email || '');
  return (
    <div className="eq-detail" id={'enquiry-' + item.id}>
      <div>
        <h4>{item.product_of_interest || 'General enquiry'}</h4>
        <p className="eq-message">{item.message || 'No message included.'}</p>
        <div className="eq-actions">
          {phone && <a className="btn btn-primary btn-sm" href={'tel:' + phone}>Call</a>}
          {whatsapp && <a className="btn btn-outline btn-sm" href={'https://wa.me/' + whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {canEmail && <a className="btn btn-outline btn-sm" href={'mailto:' + email}>Email</a>}
        </div>
      </div>
      <div className="eq-person">
        <strong>{item.name}</strong>
        {item.hospital_lab_name && <span>{item.hospital_lab_name}</span>}
        {item.company && <span>{item.company}</span>}
        {item.phone && <span>{item.phone}</span>}
        {email && <span>{email}</span>}
        {tracking && <label>Enquiry status
          <select className="form-control" disabled={saving} value={item.status}
            onChange={event => onChange(item, event.target.value)}>
            {Object.entries(statuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
          </select>
        </label>}
        {feedback}
      </div>
    </div>
  );
}

export default function AdminEnquiries() {
  const location = useLocation();
  const [open, setOpen] = useState(location.state?.enquiryId || null);
  const [inbox, setInbox] = useState(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    readInbox(signal).then(result => {
      if (signal.aborted) return;
      setInbox(result);
      if (!result.tracking) setFilter('all');
    }).catch(() => {
      if (!signal.aborted) setError('Could not load the inbox. Check your connection and admin access, then refresh.');
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [version]);

  function refresh() {
    setError('');
    setNotice('');
    setLoading(true);
    setPage(0);
    setVersion(v => v + 1);
  }

  async function changeStatus(item, status) {
    if (saving || loading) return;
    setSaving(true);
    setError('');
    setNotice('Saving…');
    try {
      // Match the previous value so a stale tab cannot silently overwrite another change.
      const result = await supabase.from('enquiries').update({ status })
        .eq('id', item.id).eq('status', item.status).select('id,status').single();
      if (result.error || result.data?.status !== status || result.data?.id !== item.id) throw new Error();
      setInbox(prev => ({ ...prev, items: prev.items.map(row => row.id === item.id ? { ...row, status } : row) }));
      setNotice('Saved as ' + statuses[status] + '.');
      if (filter !== 'all') {
        setOpen(null);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch {
      setNotice('');
      setError('Could not confirm the change. Refresh the inbox to check the latest status before trying again.');
    } finally {
      setSaving(false);
    }
  }

  const term = search.trim().toLowerCase();
  const phoneTerm = term.replace(/[ +().-]/g, '');
  const matches = (inbox?.items || []).filter(row => !term ||
    fields.some(key => row[key]?.toLowerCase().includes(term)) ||
    (/^\d+$/.test(phoneTerm) && row.phone?.replace(/\D/g, '').includes(phoneTerm)));
  const visible = filter === 'all' ? matches : matches.filter(row => row.status === filter);
  const last = Math.max(0, Math.ceil(visible.length / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const busy = loading || saving;
  const showInline = !loading && visible.slice(start, start + pageSize).some(item => item.id === open);
  const feedback = error
    ? <p className="eq-error" role="alert">{error}</p>
    : <p className="eq-notice" role="status">{notice}</p>;

  return (
    <section className="eq-inbox" aria-label="Customer enquiries">
      <div className="eq-head">
        <div><h2>Enquiry inbox</h2><p>Newest first · Times in IST</p></div>
        <button className="btn btn-outline btn-sm" onClick={refresh} disabled={busy}>Refresh</button>
      </div>
      {!showInline && feedback}
      {loading ? <LoadingSpinner /> : inbox && <>
        {!inbox.tracking && <p className="eq-setup">You can read and reply to enquiries. Run the V8 database update to enable status tracking, then refresh.</p>}
        <div className="eq-tools">
          <div className="eq-filters" aria-label="Filter enquiries" role="group">
            {Object.entries(inbox.tracking ? filters : { all: 'All' }).map(([key, label]) =>
              <button key={key} aria-pressed={filter === key} disabled={saving}
                onClick={() => { setFilter(key); setPage(0); setOpen(null); setNotice(''); }}>
                {label} <span>{key === 'all' ? matches.length : matches.filter(row => row.status === key).length}</span>
              </button>)}
          </div>
          <input aria-label="Search enquiries" className="form-control" type="search" value={search}
            placeholder="Search name, phone, product…" onChange={event => {
              setSearch(event.target.value); setPage(0); setOpen(null); setNotice('');
            }} />
        </div>
        <div className="eq-list">
          {!visible.length && <div className="eq-empty">
            <h3>{inbox.items.length ? 'No matches' : 'No enquiries yet'}</h3>
            <p>{inbox.items.length ? 'Try a different search or filter.' : 'Messages from the contact form will appear here.'}</p>
          </div>}
          {visible.slice(start, start + pageSize).map(item => {
            const expanded = open === item.id;
            return (
              <article key={item.id} className="eq-card">
                <button className="eq-summary" aria-expanded={expanded}
                  aria-controls={expanded ? 'enquiry-' + item.id : undefined}
                  onClick={() => { setOpen(expanded ? null : item.id); setNotice(''); }}>
                  <span className="eq-customer"><strong>{item.name || 'Unnamed customer'}</strong>
                    <small>{item.hospital_lab_name || item.company || item.phone || item.email}</small>
                  </span>
                  <span className="eq-subject"><strong>{item.product_of_interest || 'General enquiry'}</strong>
                    <small>{item.message || 'No message included'}</small>
                  </span>
                  <span className="eq-meta">
                    {inbox.tracking && <span className={'eq-tag eq-' + item.status}>{statuses[item.status]}</span>}
                    <small>{receivedAt(item.created_at)}</small>
                  </span>
                  <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
                </button>
                {expanded && <Details item={item} tracking={inbox.tracking} saving={busy} onChange={changeStatus} feedback={feedback} />}
              </article>
            );
          })}
        </div>
        {last > 0 && <div className="eq-pages">
          <button className="btn btn-ghost btn-sm" disabled={!current || saving} onClick={() => setPage(current - 1)}>Previous</button>
          <span>{current + 1} / {last + 1}</span>
          <button className="btn btn-ghost btn-sm" disabled={current === last || saving} onClick={() => setPage(current + 1)}>Next</button>
        </div>}
      </>}
    </section>
  );
}
