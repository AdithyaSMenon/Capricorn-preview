import { useRef, useState } from 'react';

// Render the large view only on demand, including for off-screen swipe cards.
export default function ProductImageDialog({ product, detail = false, onError }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(null);
  const image = useRef(null);
  const label = 'Enlarge image of ' + product.name;

  function show() {
    setOpen(true);
    dialog.current.showModal();
  }

  function toggleZoom() {
    if (zoom) return setZoom(null);
    const photo = image.current;
    if (photo?.naturalWidth) {
      setZoom({ width: photo.width * 2, height: photo.height * 2 });
    }
  }

  return <>
    <button type="button" className={detail ? 'product-detail-image' : 'product-image-button'}
      aria-label={label} onClick={show}>
      <img src={product.image_url} alt={product.name} loading={detail ? 'eager' : 'lazy'}
        onError={onError} />
      {!detail && <span className="product-zoom-label">Enlarge image</span>}
    </button>
    {detail && <button type="button" className="product-detail-zoom" onClick={show}>Enlarge product image</button>}
    <dialog ref={dialog} className="product-image-dialog" aria-label={'Image of ' + product.name}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      onClose={() => { setOpen(false); setZoom(null); }}>
      {open && <div className="product-image-dialog-inner">
        <div className="photo-controls">
          <button type="button" className="product-dialog-close" onClick={toggleZoom}>{zoom ? 'Fit image' : 'Zoom 2×'}</button>
          <button type="button" className="product-dialog-close" aria-label="Close enlarged image" onClick={() => dialog.current.close()}>Close ×</button>
        </div>
        <div className="photo-viewport" tabIndex={zoom ? 0 : undefined}>
          <img ref={image} src={product.image_url} alt={product.name} className={zoom ? 'photo-zoomed' : ''} style={zoom || undefined} />
        </div>
        <p>{product.name}</p>
        <a href={product.image_url} target="_blank" rel="noopener noreferrer">Open original image</a>
      </div>}
    </dialog>
  </>;
}
