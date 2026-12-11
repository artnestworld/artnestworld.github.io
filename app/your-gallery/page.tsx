import type { Metadata } from 'next';
import ArtWall from '@/components/ArtWall';

export const metadata: Metadata = { title: 'The Wall', description: 'Sketches and drawings left behind by guests at ArtNest. Snap yours and pin it to the wall.' };
export default function WallPage() { return <main id="main" className="wall-page"><ArtWall /></main>; }
