import type { Metadata } from 'next';
import ArtWall from '@/components/ArtWall';
import './wall.css';

export const metadata: Metadata = { title: 'Your gallery', description: 'Leave a little art behind. Share your artwork with the ArtNestWorld community.' };
export default function GalleryPage() { return <main id="main"><ArtWall /></main>; }
