'use client';
import { useState } from 'react';

export function InquiryForm({ to }: { to: { name: string; url: string } }) {
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const today = new Date().toLocaleDateString('en-CA');
  return <form className="enquiry" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (String(data.get('departure')) <= String(data.get('arrival'))) { setError('Please choose a check-out date after your check-in date.'); return; }
    setError(''); setCopied(false);
    const notes = String(data.get('notes') || '').trim();
    setMessage(`Hello! I’m ${data.get('name')}. I’d like to ask about staying at ArtNEST Gallery Stay from ${data.get('arrival')} to ${data.get('departure')}, for ${data.get('guests')} ${data.get('guests') === '1' ? 'guest' : 'guests'}.${notes ? ` ${notes}` : ''}`);
  }}>
    <div className="field-row">
      <label>Your name<input name="name" required autoComplete="name" /></label>
      <label>Guests<select name="guests" defaultValue="2">{[1, 2, 3, 4, 5, 6].map(n => <option value={n} key={n}>{n}</option>)}</select></label>
    </div>
    <div className="field-row">
      <label>Check-in<input name="arrival" type="date" required min={today} /></label>
      <label>Check-out<input name="departure" type="date" required min={today} /></label>
    </div>
    <label>Anything else? <span className="optional">optional</span><textarea name="notes" rows={2} /></label>
    <button className="button" type="submit">Write my message</button>
    {error && <p role="alert" className="error">{error}</p>}
    {message && <div className="enquiry-result" role="status">
      <p>{message}</p>
      <div className="link-row">
        <button type="button" className="ink-link" onClick={async () => { try { await navigator.clipboard.writeText(message); setCopied(true); } catch { setError('Please select and copy the message above.'); } }}>{copied ? 'Copied ✓' : 'Copy message'}</button>
        <a className="ink-link" href={to.url} target="_blank" rel="noreferrer">Send to {to.name} ↗</a>
      </div>
    </div>}
  </form>;
}
