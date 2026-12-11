'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, ImagePlus, RefreshCw, X } from 'lucide-react';
import { optimizeArtwork, type Artwork } from '@/lib/artwork';

const endpoint = process.env.NEXT_PUBLIC_ART_WALL_ENDPOINT || '';
type Optimized = Awaited<ReturnType<typeof optimizeArtwork>>;

async function request(params: string, body?: object) {
  const response = await fetch(`${endpoint}${params}`, body
    ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: AbortSignal.timeout(60000) }
    : { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error('The wall could not be reached. Please try again.');
  const data = await response.json();
  if (!data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

// A tiny, stable tilt per card so the wall feels pinned up by hand.
const tilt = (id: string) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h % 7) - 3) * 0.45; };

export default function ArtWall() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [photo, setPhoto] = useState<Optimized | null>(null);
  const [processing, setProcessing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(endpoint));
  const [error, setError] = useState('');
  const [wallError, setWallError] = useState('');
  const [toast, setToast] = useState('');
  const [fresh, setFresh] = useState('');
  const [place, setPlace] = useState('');
  const [selected, setSelected] = useState<Artwork | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sequence = useRef(0);
  const detailSequence = useRef(0);
  const submissionId = useRef('');

  async function refresh() {
    if (!endpoint) return;
    setLoading(true); setWallError('');
    try { const data = await request('?action=list'); setArtworks(data.artworks); }
    catch { setWallError('We couldn’t load the wall just now. Please try again.'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    setPlace((new URLSearchParams(window.location.search).get('place') || '').slice(0, 80));
    // QR codes link to #share-art: open the sheet so the camera is one tap away.
    const fromLink = () => { if (window.location.hash === '#share-art' && !sheet.current?.open) sheet.current?.showModal(); };
    fromLink(); window.addEventListener('hashchange', fromLink); void refresh();
    return () => window.removeEventListener('hashchange', fromLink);
  }, []);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 6000); return () => clearTimeout(t); }, [toast]);

  async function choose(file?: File) {
    const current = ++sequence.current;
    setPhoto(null); setError('');
    if (!file) { setProcessing(false); return; }
    if (!sheet.current?.open) sheet.current?.showModal();
    setProcessing(true);
    try {
      const result = await optimizeArtwork(file);
      if (current === sequence.current) { setPhoto(result); submissionId.current = crypto.randomUUID(); }
    } catch (e) { if (current === sequence.current) setError(e instanceof Error ? e.message : 'Could not open that photo.'); }
    finally { if (current === sequence.current) setProcessing(false); }
  }

  function closeSheet(force = false) {
    if (busy && !force) return;
    sheet.current?.close();
    if (window.location.hash === '#share-art') history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo || busy || processing) return;
    const fields = new FormData(event.currentTarget);
    const entry = {
      id: submissionId.current,
      artist: String(fields.get('artist') || '').trim() || 'A guest',
      title: String(fields.get('title') || '').trim() || 'Untitled',
      country: '', place: place.trim(), location: '',
      image: photo.thumbnail.data, display: photo.display.data,
      consent: true, website: String(fields.get('website') || ''),
    };
    setBusy(true); setError('');
    try {
      let saved: Artwork;
      if (endpoint) saved = (await request('', entry)).artwork;
      else saved = { id: entry.id, artist: entry.artist, title: entry.title, place: entry.place, image: entry.display, created: new Date().toISOString() };
      setArtworks(prev => [saved, ...prev.filter(a => a.id !== saved.id)]);
      setFresh(saved.id);
      setToast(endpoint ? 'Pinned! Thank you for leaving a little art behind.' : 'Pinned in preview mode. It stays on this device until the Google connection is set up.');
      ++sequence.current; setPhoto(null); form.current?.reset();
      setBusy(false); closeSheet(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(`${e instanceof Error ? e.message : 'Could not pin your art.'} You can safely try again. It won’t be posted twice.`);
      setBusy(false);
    }
  }

  async function open(art: Artwork) {
    const current = ++detailSequence.current;
    setSelected(art); viewer.current?.showModal();
    if (!endpoint) return;
    setDetailBusy(true);
    try { const data = await request(`?action=image&id=${encodeURIComponent(art.id)}`); if (current === detailSequence.current) setSelected({ ...art, image: data.image }); }
    catch { /* keep the thumbnail */ }
    finally { if (current === detailSequence.current) setDetailBusy(false); }
  }

  const pickers = <>
    <input ref={camera} className="visually-hidden" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" onChange={e => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
    <input ref={library} className="visually-hidden" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={e => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
  </>;

  return <>
    <section className="wall-head" aria-labelledby="wall-title">
      <span className="label">The Wall{place && ` · ${place}`}</span>
      <h1 id="wall-title">Little art, <em>left behind.</em></h1>
      <p>Sketches, doodles and drawings made at ArtNest by people passing through. Made one? Snap it and pin it up. No account needed.</p>
      {endpoint && <button className="ink-link refresh" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''} aria-hidden="true" />{loading ? 'Loading…' : 'Refresh'}</button>}
    </section>

    {toast && <p className="toast" role="status">{toast}</p>}
    {wallError && <p className="wall-error" role="alert">{wallError}</p>}

    <section className="wall" aria-label="Artworks on the wall">
      {artworks.length ? artworks.map((art, i) => <button
        key={art.id}
        className={`pin${art.id === fresh ? ' is-fresh' : ''}`}
        style={{ '--tilt': `${tilt(art.id)}deg` } as React.CSSProperties}
        onClick={() => void open(art)}
        aria-label={`${art.title} by ${art.artist}. Open larger`}
      >
        <img src={art.image} alt="" loading={i < 6 ? 'eager' : 'lazy'} />
        <span className="pin-caption"><em>{art.title}</em><span>{art.artist}{art.place ? ` · ${art.place}` : ''}</span></span>
      </button>) : <div className="wall-empty">
        {loading ? <p>Gathering the drawings…</p> : <><p className="wall-empty-title">The wall is waiting for its first drawing.</p><p>It could be yours.</p></>}
      </div>}
    </section>

    <div className="snap-bar">
      <button className="snap" onClick={() => camera.current?.click()}><Camera size={20} strokeWidth={1.6} aria-hidden="true" />Snap &amp; pin your art</button>
      <button className="snap-alt" onClick={() => library.current?.click()} aria-label="Choose a photo from your device"><ImagePlus size={20} strokeWidth={1.6} aria-hidden="true" /></button>
    </div>
    {pickers}

    <dialog ref={sheet} className="sheet" aria-labelledby="sheet-title" onCancel={e => { e.preventDefault(); closeSheet(); }} onClick={e => { if (e.target === e.currentTarget) closeSheet(); }}>
      <div className="sheet-inner" id="share-art">
        <button className="close" type="button" aria-label="Close" disabled={busy} onClick={() => closeSheet()}><X size={20} /></button>
        <h2 id="sheet-title">{photo ? 'Looking good.' : 'Pin your art'}</h2>

        {processing ? <div className="sheet-photo is-loading"><span>Preparing your photo…</span></div>
          : photo ? <div className="sheet-photo"><img src={photo.display.data} alt="Your photo, ready to pin" /><button type="button" className="ink-link retake" onClick={() => camera.current?.click()} disabled={busy}>Retake</button></div>
          : <div className="sheet-pickers">
              <button type="button" className="snap" onClick={() => camera.current?.click()}><Camera size={20} strokeWidth={1.6} aria-hidden="true" />Take a photo</button>
              <button type="button" className="ink-link" onClick={() => library.current?.click()}>or choose one from your phone</button>
            </div>}

        {error && <p className="error" role="alert">{error}</p>}

        {(photo || processing) && <form ref={form} onSubmit={submit} className="sheet-form">
          <fieldset disabled={busy}>
            <div className="field-row">
              <label>Your name <span className="optional">optional</span><input name="artist" maxLength={60} autoComplete="nickname" placeholder="A guest" /></label>
              <label>Title <span className="optional">optional</span><input name="title" maxLength={100} placeholder="Untitled" /></label>
            </div>
            <div className="honey" aria-hidden="true"><label>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <button className="button pin-button" disabled={!photo || processing || busy}>{busy ? 'Pinning…' : 'Pin it to the wall'}</button>
            <p className="fine">By pinning, you confirm it’s your work (or you have permission) and that it may be shown publicly on this site{place ? `, marked as made at ${place}` : ''}. Please keep it suitable for everyone.</p>
            {!endpoint && <p className="fine preview-note">Preview mode: the Google Sheet isn’t connected yet, so this stays on your device.</p>}
          </fieldset>
        </form>}
      </div>
    </dialog>

    <dialog ref={viewer} className="viewer" aria-labelledby="viewer-title" onClick={e => { if (e.target === e.currentTarget) viewer.current?.close(); }} onClose={() => { ++detailSequence.current; setDetailBusy(false); }}>
      <button className="close" aria-label="Close" onClick={() => viewer.current?.close()}><X size={20} /></button>
      {selected && <figure><img src={selected.image} alt={selected.title} /><figcaption><h2 id="viewer-title">{selected.title}</h2><p>{selected.artist}{selected.country ? ` · ${selected.country}` : ''}{selected.place ? ` · ${selected.place}` : ''}</p>{detailBusy && <p className="fine">Loading a sharper copy…</p>}</figcaption></figure>}
    </dialog>
  </>;
}
