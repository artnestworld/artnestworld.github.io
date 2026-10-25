'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, ImagePlus } from 'lucide-react';
export const instagram = 'https://www.instagram.com/sandeepa_vithanage/';
const destinations = [['/', 'Home'], ['/stay/', 'Stay'], ['/cafe/', 'Cafe'], ['/walks/', 'Walks'], ['/your-gallery/', 'Your gallery']];
export function Header() {
  const path = usePathname();
  if (path?.startsWith('/your-gallery')) return null;
  return <header className={`site-header bento-site-header${path === '/' ? ' home-site-header' : ''}`}><Link className="wordmark" href="/" aria-label="ArtNestWorld home">artnest<span>world</span><i>✳</i></Link><nav className="site-links" aria-label="Main navigation">{destinations.map(([href, label]) => <Link key={href} href={href} aria-current={(path?.replace(/\/$/, '') || '/') === (href.replace(/\/$/, '') || '/') ? 'page' : undefined}>{label}</Link>)}</nav><Link className="site-add-art" href="/your-gallery/#share-art"><ImagePlus size={15} /><span>Add your art</span></Link></header>;
}
export function Footer() {
  const path = usePathname();
  if (path?.startsWith('/your-gallery')) return null;
  return <footer className="site-footer"><span>© {new Date().getFullYear()} ArtNestWorld</span><span className="site-footer-note">Made with a little art & a lot of heart.</span><nav aria-label="Footer navigation"><Link href="/#our-story">Our story</Link><a href={instagram} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13} /></a></nav></footer>;
}
