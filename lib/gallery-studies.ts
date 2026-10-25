import type { Artwork } from './artwork';

// Original vector studies for the unconnected design preview, not visitor submissions.
export const galleryStudies: Artwork[] = [
  ['sunroom', 'Sunroom'], ['blue-hour', 'Blue hour'], ['wild-stems', 'Wild stems'],
  ['terracotta', 'Terracotta'], ['coast', 'A quieter coast'], ['lemons', 'Sunday lemons'],
  ['night-garden', 'Night garden'], ['paper-shapes', 'Paper play'], ['vase', 'Something growing'],
  ['arches', 'Passing through'], ['little-house', 'Somewhere slow'], ['pink-moon', 'Pink moon'],
].map(([id, title]) => ({ id: `study-${id}`, title, artist: 'ArtNest study', place: '', image: `/images/gallery/${id}.svg`, created: '' }));
