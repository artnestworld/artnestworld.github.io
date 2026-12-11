'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { galleries, social, studio } from '@/lib/site';

const links = [['/stay/', 'Stay'], ['/cafe/', 'Café'], ['/walks/', 'Walks'], ['/your-gallery/', 'The Wall']] as const;

export function Wordmark() {
  return <Link className="wordmark" href="/" aria-label="ArtNest World, home"><img src="/images/artnest-logo-480.webp" alt="" width={480} height={114} /><span className="wordmark-world" aria-hidden="true">world</span></Link>;
}

// The homepage is just the logo and three gates, so it has no header or footer.
export function Header() {
  const path = usePathname() || '/';
  if (path === '/') return null;
  return <header className="site-header">
    <Wordmark />
    <nav aria-label="Main">
      {links.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>{label}</Link>)}
    </nav>
  </header>;
}

export function Footer() {
  const path = usePathname() || '/';
  if (path === '/') return null;
  return <footer className={`site-footer${path.startsWith('/your-gallery') ? ' is-wall' : ''}`}>
    <div className="footer-mark"><Wordmark /><p>Stay, sip and wander through an artist’s world. Galle Fort, Sri Lanka.</p></div>
    <nav aria-label="Footer">
      <div><span className="label">Explore</span>{links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</div>
      <div><span className="label">Follow</span>{[social.stay, social.cafe, social.artist].map(a => <a key={a.handle} href={a.url} target="_blank" rel="noreferrer">{a.name}</a>)}</div>
      <div><span className="label">Art’o’San</span>{galleries.map(g => <a key={g.name} href={g.url} target="_blank" rel="noreferrer">{g.name.replace('Art’o’San ', '')}</a>)}<a href={social.imagine.url} target="_blank" rel="noreferrer">{social.imagine.name}</a><a href={studio} target="_blank" rel="noreferrer">Studio website</a></div>
    </nav>
    <p className="footer-small">© {new Date().getFullYear()} ArtNest World. Artwork © Sandeepa Vithanage.</p>
  </footer>;
}
