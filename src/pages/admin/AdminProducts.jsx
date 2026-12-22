import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Catalogue } from './AdminCrud';
import { smallPhoto, webLink } from '../../lib/catalogue';

function ProductList({ items, matches, actions }) {
  const [photos, setPhotos] = useState({});
  const [filter, setFilter] = useState('all');
  const rows = items.map(item => {
    const photo = photos[item.id];
    const state = !item.image_url ? 'missing' : photo?.url === item.image_url ? photo.state : 'pending';
    return { item, photo, state };
  });
  function record(item, image) {
    const { naturalWidth: w, naturalHeight: h } = image || {};
    const vector = /\.svg($|[?#])/i.test(item.image_url);
    const state = !w || !h ? 'broken' : !vector && Math.max(w, h) < smallPhoto ? 'low' : 'ok';
    const size = vector ? 'SVG' : w + ' × ' + h + ' px';
    setPhotos(previous => ({ ...previous, [item.id]: { url: item.image_url, size, state, long: Math.max(w, h) } }));
  }
  const count = key => rows.filter(row => row.state === key).length;
  const visible = row => matches(row.item) && (filter === 'all' || filter === row.state);
  if (filter === 'low') rows.sort((a,b) => (a.photo?.long || 0) - (b.photo?.long || 0));
  const labels = { missing: 'No photo', broken: 'Cannot load', pending: 'Checking…', low: 'Low resolution' };

  return <>
    <div className="ce-filters" role="group" aria-label="Filter by product photo">
      {['all', 'low', 'missing', 'broken'].map(key =>
        <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
          {key === 'all' ? 'All photos' : labels[key] + ' (' + count(key) + ')'}
        </button>)}
    </div>
    <div className="ce-caption" role="status">
      {count('pending') ? 'Checking ' + count('pending') + ' photos…'
        : 'Low resolution means under ' + smallPhoto + ' px on the longest side.'}
    </div>
    {!rows.some(visible) && !count('pending') && <p className="ce-empty">No products match these filters.</p>}
    {/* Keep checking source dimensions even when a filter hides a row. */}
    {rows.map(row => {
      const { item, photo, state } = row;
      return <article key={item.id} hidden={!visible(row)} className="ce-row">
        <div className="ce-thumb">
          {item.image_url && state !== 'broken'
            ? <img key={item.image_url} src={item.image_url} alt="" decoding="async"
                onLoad={e => record(item, e.currentTarget)} onError={() => record(item, null)} />
            : state === 'missing' ? 'No photo' : 'Unavailable'}
        </div>
        <div className="ce-info">
          <Link to={'/products/' + item.id} target="_blank" rel="noopener noreferrer"><strong>{item.name}</strong> ↗</Link>
          <small>{[item.brands?.name || item.brand_name, item.categories?.name].filter(Boolean).join(' · ')}</small>
          <div className="ce-metadata">
            {(state === 'ok' || state === 'low') && <span>{photo.size}</span>}
            {labels[state] && <span className="ce-tag">{labels[state]}</span>}
            {webLink(item.brochure_url) && <a href={item.brochure_url} target="_blank" rel="noopener noreferrer">Brochure ↗</a>}
          </div>
        </div>
        {actions(item)}
      </article>;
    })}
  </>;
}

export default function AdminProducts() {
  return <Catalogue table="products" title="Products">
    {props => <ProductList {...props} />}
  </Catalogue>;
}
