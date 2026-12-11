import { Arches3D, type ArchGate } from '@/components/Arches3D';
import { Wordmark } from '@/components/SiteChrome';
import { streams } from '@/lib/site';

// The homepage is only the logo and three white arches: Stay, Café and Walks.
export default function Home() {
  const gates: ArchGate[] = streams.map(s => ({ slug: s.slug, name: s.name }));
  return <main id="main" className="home">
    <h1 className="visually-hidden">ArtNest World: stay, café and walks in Galle Fort</h1>
    <Wordmark />
    <Arches3D gates={gates} />
  </main>;
}
