'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, ImagePlus, MapPin, RefreshCw, X } from 'lucide-react';
import { optimizeArtwork, type Artwork } from '@/lib/artwork';
import { galleryStudies } from '@/lib/gallery-studies';
import Link from 'next/link';
import { instagram } from './SiteChrome';

const endpoint = process.env.NEXT_PUBLIC_ART_WALL_ENDPOINT || '';
type Optimized = Awaited<ReturnType<typeof optimizeArtwork>>;
async function request(params: string, body?: object) {
  const response = await fetch(`${endpoint}${params}`, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: AbortSignal.timeout(60000) } : { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error('The gallery could not be reached. Please try again.');
  const data = await response.json();
  if (!data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export default function ArtWall() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [optimized, setOptimized] = useState<Optimized | null>(null);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [wallError, setWallError] = useState('');
  const [message, setMessage] = useState('');
  const [place, setPlace] = useState('');
  const [location, setLocation] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [selected, setSelected] = useState<Artwork | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const sequence = useRef(0);
  const detailSequence = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const uploadDialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const submissionId = useRef('');

  async function refresh() {
    if (!endpoint) return;
    setLoading(true); setWallError('');
    try { const data = await request('?action=list'); setArtworks(data.artworks); }
    catch { setWallError('We couldn’t load the wall. Please try refreshing it.'); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    setPlace((new URLSearchParams(window.location.search).get('place') || '').slice(0, 80));
    const openFromLink = () => { if (window.location.hash === '#share-art' && !uploadDialog.current?.open) uploadDialog.current?.showModal(); };
    openFromLink(); window.addEventListener('hashchange', openFromLink); void refresh();
    return () => window.removeEventListener('hashchange', openFromLink);
  }, []);

  async function choose(file?: File) {
    const current = ++sequence.current;
    setOptimized(null); setError(''); setMessage('');
    if (!file) { setProcessing(false); return; }
    setProcessing(true);
    try { const result = await optimizeArtwork(file); if (current === sequence.current) { setOptimized(result); submissionId.current = crypto.randomUUID(); } }
    catch (e) { if (current === sequence.current) setError(e instanceof Error ? e.message : 'Could not open image.'); }
    finally { if (current === sequence.current) setProcessing(false); }
  }
  function locate() {
    if (!navigator.geolocation) { setLocationNote('Location isn’t available. You can type a place instead.'); return; }
    setLocating(true); setLocationNote('');
    navigator.geolocation.getCurrentPosition(position => {
      setLocation(`${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)}`);
      setLocationNote('Approximate coordinates added. They will be visible with your artwork.'); setLocating(false);
    }, () => { setLocationNote('Location wasn’t shared. You can type a place or continue without it.'); setLocating(false); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!optimized || busy || processing) return;
    const fields = new FormData(event.currentTarget);
    if (!String(fields.get('artist')).trim() || !String(fields.get('title')).trim()) { setError('Please add your name and an artwork title.'); return; }
    setBusy(true); setError(''); setMessage('');
    const entry = { id: submissionId.current, artist: String(fields.get('artist')).trim(), title: String(fields.get('title')).trim(), country: String(fields.get('country') || '').trim(), place: place.trim(), location, image: optimized.thumbnail.data, display: optimized.display.data, consent: fields.get('consent') === 'on', website: String(fields.get('website') || '') };
    try {
      if (endpoint) {
        const result = await request('', entry);
        setArtworks(previous => [result.artwork, ...previous.filter(item => item.id !== result.artwork.id)].slice(0, 24));
        setMessage('Your artwork is on the wall. Thank you for leaving a little art behind!');
      } else {
        setArtworks(previous => [{ ...entry, place: [entry.place, location].filter(Boolean).join(' · '), created: new Date().toISOString(), image: entry.display }, ...previous]);
        setMessage('Preview added on this device only. It will disappear when you reload. Public submissions need the Google connection.');
      }
      ++sequence.current; setOptimized(null); setLocation(''); setLocationNote(''); form.current?.reset(); uploadDialog.current?.close();
    } catch (e) { setError(`${e instanceof Error ? e.message : 'Could not submit.'} If the connection timed out, refresh the wall before retrying. Retrying this image will not create a duplicate.`); }
    finally { setBusy(false); }
  }
  async function openArtwork(art: Artwork) {
    const current = ++detailSequence.current;
    setSelected(art); dialog.current?.showModal();
    if (!endpoint || art.id.startsWith('study-')) return;
    setDetailBusy(true);
    try { const data = await request(`?action=image&id=${encodeURIComponent(art.id)}`); if (current === detailSequence.current) setSelected({ ...art, image: data.image }); }
    catch { /* The thumbnail stays visible if a larger image cannot load. */ }
    finally { if (current === detailSequence.current) setDetailBusy(false); }
  }
  const wall = endpoint ? artworks : [...artworks, ...galleryStudies];
  return <>
    <section className="wall-section gallery-bento" aria-labelledby="wall-title"><div className="art-grid">
      <header className="bento-nav bento-panel"><Link className="wordmark" href="/" aria-label="ArtNestWorld home">artnest<span>world</span><i>✳</i></Link><nav aria-label="Main navigation"><Link href="/">Home</Link><Link href="/stay/">Stay</Link><Link href="/cafe/">Cafe</Link><Link href="/walks/">Walks</Link><Link href="/your-gallery/" aria-current="page">Your gallery</Link></nav><button className="bento-add-art" onClick={() => uploadDialog.current?.showModal()}><ImagePlus size={15} strokeWidth={1.7} /><span>Add your art</span></button></header>
      <div className="bento-title bento-panel"><span className="eyebrow">OUR COMMUNITY CANVAS</span><h1 id="wall-title">Your<br /><em>gallery.</em></h1><p>A little of you.<br />A wall of us.</p><span className="bento-star" aria-hidden="true">✳</span></div>
      {wallError && <p role="alert" className="bento-status error">{wallError}</p>}
      {message && <p className="bento-status wall-success" role="status">{message}</p>}
      {wall.length ? wall.map((art, index) => <button className={`art-card art-tile-${index % 8}${art.id.startsWith('study-') ? ' art-study' : ''}`} key={art.id} onClick={() => void openArtwork(art)} aria-label={`${art.title}, by ${art.artist}${art.country ? `, ${art.country}` : ''}. View artwork`}><div className="art-mount"><img src={art.image} alt={art.title} loading={index < 6 ? 'eager' : 'lazy'} /></div><div className="art-caption"><h3>{art.title}</h3><ArrowUpRight size={14} aria-hidden="true" /></div></button>) : <div className="wall-empty bento-panel"><ImagePlus size={30} strokeWidth={1} /><h3>{loading ? 'Gathering the little moments…' : 'The first mark could be yours.'}</h3></div>}
      <div className="bento-note bento-panel"><span className="eyebrow">{endpoint ? 'MADE BY YOU' : 'PREVIEW COLLECTION'}</span><p>Little moments.<br />Different perspectives.</p>{endpoint ? <button className="text-link" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14} className={loading ? 'is-spinning' : ''} />{loading ? 'Refreshing…' : 'Refresh wall'}</button> : <span className="bento-note-small">Original ArtNest studies</span>}</div>
      <footer className="bento-footer bento-panel"><span>© {new Date().getFullYear()} ArtNestWorld</span><span className="bento-footer-note">Made with a little art & a lot of heart.</span><nav aria-label="Footer navigation"><Link href="/#our-story">Our story</Link><a href={instagram} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13} /></a></nav></footer>
    </div>
    </section>
    <dialog ref={uploadDialog} className="upload-dialog" aria-labelledby="upload-title" onCancel={e => { if (busy) e.preventDefault(); }} onClick={e => { if (e.target === e.currentTarget && !busy) uploadDialog.current?.close(); }}><button className="dialog-close" type="button" aria-label="Close upload" disabled={busy} onClick={() => uploadDialog.current?.close()}><X /></button><div className="wall-share" id="share-art"><div className="wall-share-copy"><span className="eyebrow">A PLACE FOR YOUR ART</span><h2 id="upload-title">Leave your mark.</h2><p>Choose a piece. Add your name. Join the wall.</p></div>
      {!endpoint && <p className="upload-preview-note">Preview only. Your upload stays on this page until you reload.</p>}
      <form ref={form} onSubmit={submit} className="wall-form"><fieldset disabled={busy}>
        <label className="upload-zone"><ImagePlus size={28} /><strong>{processing ? 'Preparing your artwork…' : optimized ? 'Choose a different artwork' : 'Choose your artwork'}</strong><span>JPG, PNG or WebP · up to 15 MB</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void choose(e.target.files?.[0])} /></label>
        {optimized && <div className="upload-preview"><img src={optimized.display.data} alt="Your artwork preview" /><span>Ready to share · {Math.round(optimized.display.bytes / 1024)} KB {optimized.display.bytes < optimized.originalBytes && `· ${Math.round((1 - optimized.display.bytes / optimized.originalBytes) * 100)}% smaller`}</span></div>}
        <div className="form-grid"><label>Your name<input name="artist" required maxLength={60} autoComplete="nickname" placeholder="How should we credit you?" /></label><label>Artwork title<input name="title" required maxLength={100} placeholder="Give your moment a name" /></label></div>
        <label>Your country <span className="optional">Optional · public</span><input name="country" maxLength={60} autoComplete="country-name" placeholder="e.g. Sri Lanka" /></label>
        <label>Where are you creating? <span className="optional">Optional · public</span><input value={place} onChange={e => setPlace(e.target.value)} maxLength={80} placeholder="e.g. ArtNest Cafe, Galle" /></label>
        <div className="location-actions"><button className="text-link" type="button" onClick={locate} disabled={locating}><MapPin size={16} />{locating ? 'Finding your location…' : location ? 'Update approximate location' : 'Use approximate phone location'}</button>{location && <button type="button" className="text-link" onClick={() => { setLocation(''); setLocationNote('Location removed.'); }}>Remove location</button>}</div>
        <p className="wall-small" role="status">{locationNote || 'Only requested when you tap. Rounded coordinates are public; sharing is optional.'}{location && ` (${location})`}</p>
        <div className="wall-honey" aria-hidden="true"><label>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <label className="wall-consent"><input name="consent" type="checkbox" required /><span>This is my artwork, or I have permission to share it. I allow ArtNestWorld to display it publicly with my name and any location I provide.</span></label>
        <p className="wall-small">Appears immediately. Please keep it suitable for everyone.</p>
        <button className="button primary wall-submit" disabled={!optimized || processing || busy || locating}>{busy ? 'Sharing your artwork…' : endpoint ? 'Share on the wall' : 'Try adding to the preview'}<ArrowUpRight size={18} /></button>
        </fieldset><div aria-live="polite">{error && <p className="error" role="alert">{error}</p>}{message && <p className="wall-success" role="status">{message}</p>}</div>
      </form>
    </div></dialog>
    <dialog ref={dialog} className="art-dialog" aria-labelledby="artwork-title" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }} onClose={() => { ++detailSequence.current; setDetailBusy(false); }}><button className="dialog-close" aria-label="Close artwork" onClick={() => dialog.current?.close()}><X /></button>{selected && <><img src={selected.image} alt={selected.title} /><h2 id="artwork-title">{selected.title}</h2><p>by {selected.artist}{selected.country ? ` · ${selected.country}` : ''}{selected.place ? ` · ${selected.place}` : ''}</p>{detailBusy && <p role="status">Loading larger image…</p>}</>}</dialog>
  </>;
}
