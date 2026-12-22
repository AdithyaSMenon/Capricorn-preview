import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { uploadProductFile } from '../../lib/storage';
import { describeError, names, smallPhoto, webLink } from '../../lib/catalogue';
import '../../styles/catalogue-admin.css';

function usePreview(file) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file && preview?.file === file ? preview.url : '';
}

function Attachment({ label, initial, value, change, pdf, logo }) {
  const { file, url, status, dimensions } = value;
  const preview = usePreview(pdf ? null : file);
  const src = file ? preview : webLink(url) ? url : '';
  const dirty = file || url !== initial;
  const vector = file?.type === 'image/svg+xml' || (!file && /\.svg($|[?#])/i.test(url));
  const low = !logo && !vector && dimensions && dimensions.long < smallPhoto;
  const id = pdf ? 'catalogue-pdf' : 'catalogue-image';

  function select(nextFile, nextUrl) {
    let error = '';
    if (nextFile) {
      if (!nextFile.size) error = 'This file is empty.';
      else if (pdf && nextFile.type !== 'application/pdf') error = 'Choose a PDF brochure.';
      else if (!pdf && !nextFile.type.startsWith('image/')) error = 'Choose an image file.';
    } else if (nextUrl && !webLink(nextUrl)) error = 'Enter a full link starting with https://';
    change({ file: nextFile, url: nextUrl, error,
      status: error ? 'error' : !pdf && (nextFile || nextUrl) ? 'checking' : 'ready' });
  }

  // A slow response for an earlier URL must never validate a new selection.
  function finish(image) {
    const width = image?.naturalWidth;
    const height = image?.naturalHeight;
    change(current => current.file !== file || current.url !== url ? current : {
      ...current, status: width && height ? 'ready' : 'error',
      error: width && height ? '' : 'Unable to display this image. Try another file or a direct image link.',
      dimensions: width && height ? { width, height, long: Math.max(width, height) } : null
    });
  }

  return <section className="ce-attachment">
    <div className="ce-line">
      <strong>{label}</strong>
      {dirty && <button type="button" className="ce-link" onClick={() => select(null, initial)}>Undo change</button>}
    </div>
    {!pdf && <div className={'ce-preview' + (logo ? ' is-logo' : '')}>
      {src && status !== 'error'
        ? <img key={src} src={src} alt={label + ' preview'} onLoad={e => finish(e.currentTarget)} onError={() => finish(null)} />
        : <span>{status === 'error' ? 'Preview unavailable' : 'No image selected'}</span>}
    </div>}
    <div aria-live="polite" className="ce-hint">
      {status === 'checking' && 'Checking image…'}
      {dimensions && <div className="ce-line">
        <b>{vector ? 'SVG' : dimensions.width + ' × ' + dimensions.height + ' px'}</b>
        <a href={src} target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>}
      {low && <p className="ce-warning">Low resolution. This may look soft when enlarged. You can still save it.</p>}
      {value.error && <p className="ce-warning">{value.error}{!dirty && ' You can still save other changes.'}</p>}
      {!pdf && !logo && <span>Use one clear photo, ideally 1200 px or more on the longest side. We keep the original file.</span>}
      {file && <div>{file.name} · {(file.size / 1048576).toFixed(2)} MB</div>}
    </div>
    <div className="ce-file">
      <input id={id} type="file" accept={pdf ? 'application/pdf' : 'image/*'} aria-label={label}
        onChange={e => {
          const chosen = e.target.files[0];
          if (chosen) select(chosen, '');
          e.target.value = '';
        }} />
      <label htmlFor={id} className="btn btn-ghost btn-sm">{(file || url ? 'Replace ' : 'Choose ') + label.toLowerCase()}</label>
      {(file || url) && <button type="button" className="ce-link ce-remove" onClick={() => select(null, '')}>Remove</button>}
    </div>
    {!file && <details>
      <summary>{initial ? 'Edit link' : 'Or paste a link'}</summary>
      <input className="form-control" aria-label={label + ' URL'} placeholder="https://…" value={url}
        onChange={e => select(null, e.target.value.trim())} />
    </details>}
  </section>;
}

function initialAttachment(url = '', check = true) {
  return { file: null, url, status: url && check && webLink(url) ? 'checking' : 'ready' };
}

export default function CatalogueEditor({ table, item, options, close, saved }) {
  const product = table === 'products';
  const category = table === 'categories';
  const label = names[table];
  const original = (product ? item.image_url : item.logo_url) || '';
  const [photo, setPhoto] = useState(() => initialAttachment(original));
  const [pdf, setPdf] = useState(() => initialAttachment(item.brochure_url || '', false));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const dialog = useRef(null);
  const uploaded = useRef(new Map());
  const changed = photo.file || photo.url !== original;
  const invalid = (changed && photo.status !== 'ready') || pdf.error;
  const action = item.id ? 'Edit ' : 'Add ';

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function fileUrl({ file, url }, bucket) {
    if (!file) return url || null;
    if (!uploaded.current.has(file)) {
      setBusy('Uploading…');
      uploaded.current.set(file, await uploadProductFile(file, bucket));
    }
    return uploaded.current.get(file);
  }

  async function save(event) {
    event.preventDefault();
    if (busy || invalid) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    if (!name) return setError('Please enter a name.');
    setError('');
    setBusy('Saving…');
    try {
      const payload = { name };
      if (category) payload.sort_order = Number(fields.get('sort_order'));
      else {
        payload.description = fields.get('description').trim() || null;
        if (!item.id || changed) payload[product ? 'image_url' : 'logo_url'] = await fileUrl(photo, 'product-images');
        if (product) {
          payload.brand_id = fields.get('brand_id') || null;
          payload.category_id = fields.get('category_id') || null;
          if (!item.id || pdf.file || pdf.url !== (item.brochure_url || '')) {
            payload.brochure_url = await fileUrl(pdf, 'product-brochures');
          }
        }
      }
      setBusy('Saving…');
      const query = supabase.from(table);
      const write = item.id ? query.update(payload).eq('id', item.id) : query.insert(payload);
      const result = await write.select('id').single();
      if (result.error) throw result.error;
      saved(name);
    } catch (err) {
      setError('Could not confirm the save. ' + describeError(err));
      setBusy('');
    }
  }

  return <dialog ref={dialog} className={'ce-dialog' + (category ? ' compact' : '')}
    aria-labelledby="ce-heading" onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <form onSubmit={save}>
      <div className="ce-line ce-head">
        <h3 id="ce-heading">{action + label}</h3>
        <button type="button" disabled={!!busy} className="modal-close" aria-label="Close" onClick={close}>×</button>
      </div>
      <div className="ce-scroll">
        <fieldset className="ce-fields" disabled={!!busy}>
          <div className="ce-stack">
            <label>{label} name *
              <input name="name" className="form-control" required defaultValue={item.name || ''} />
            </label>
            {category && <label>Sort order
              <input name="sort_order" type="number" step="1" className="form-control" defaultValue={item.sort_order ?? 0} />
              <small>Lower numbers appear first.</small>
            </label>}
            {product && ['brands', 'categories'].map(key => {
              const field = key === 'brands' ? 'brand_id' : 'category_id';
              return <label key={key}>{names[key]}
                <select name={field} className="form-control" defaultValue={item[field] || ''}>
                  <option value="">None selected</option>
                  {options[key].map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                </select>
                {!options[key].length && <small>Add a {names[key].toLowerCase()} from the sidebar first.</small>}
              </label>;
            })}
            {!category && <label>Description
              <textarea className="form-control" name="description" rows={5} defaultValue={item.description || ''}
                placeholder={product ? 'Features and specifications, one per line' : 'About this brand'} />
            </label>}
            {product && <Attachment label="Brochure" pdf initial={item.brochure_url || ''} value={pdf} change={setPdf} />}
          </div>
          {!category && <Attachment label={product ? 'Product photo' : 'Brand logo'} logo={!product}
            initial={original} value={photo} change={setPhoto} />}
        </fieldset>
      </div>
      <div className="ce-footer">
        {error && <div className="ce-error" role="alert">{error}</div>}
        <div className="ce-actions">
          <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={close}>Cancel</button>
          <button className="btn btn-primary btn-sm" type="submit" disabled={!!busy || !!invalid}>{busy || 'Save ' + label}</button>
        </div>
      </div>
    </form>
  </dialog>;
}
