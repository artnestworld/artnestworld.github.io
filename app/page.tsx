import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { instagram } from '@/components/SiteChrome';
import './home.css';

const destinations = [
  { slug: 'stay', title: 'Stay', line: 'Make yourself at home.', image: '/images/stay.jpg', alt: 'Warm apartment interior — illustrative photograph' },
  { slug: 'cafe', title: 'Cafe', line: 'A table for your imagination.', image: '/images/cafe.jpg', alt: 'Cafe interior — illustrative photograph' },
  { slug: 'walks', title: 'Walks', line: 'Take the scenic route.', image: '/images/walks.jpg', alt: 'Green landscape — illustrative photograph' },
];

export default function Home() {
  return <main id="main" className="site-board home-board home-focused">
    <section className="home-introduction" aria-labelledby="home-title"><h1 id="home-title">Find your place in the nest.</h1><p>Stay, sip, or wander. Make yourself at home.</p></section>
    <section className="home-destination-tiles" aria-label="Explore Stay, Cafe, and Walks">
      {destinations.map((destination, index) => <Link id={index === 0 ? 'explore' : undefined} href={`/${destination.slug}/`} className={`site-tile destination-tile destination-${destination.slug}`} key={destination.slug}>
        <div className="destination-photo"><img src={destination.image} alt={destination.alt} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} /></div>
        <div className="destination-copy"><div className="destination-title"><h2>{destination.title}</h2><ArrowUpRight size={25} aria-hidden="true" /></div><p>{destination.line}</p></div>
      </Link>)}
    </section>
    <aside className="home-secondary" aria-label="More about ArtNestWorld"><details id="our-story"><summary>About ArtNestWorld</summary><p>Inspired by artist and architect Sandeepa Vithanage, ArtNestWorld brings together welcoming spaces, shared tables, and a curiosity for the world around us.</p><a className="text-link" href={instagram} target="_blank" rel="noreferrer">Meet the artist <ArrowUpRight size={15} /></a></details><Link className="home-gallery-link" href="/your-gallery/">Explore your gallery <ArrowUpRight size={15} /></Link></aside>
  </main>;
}
