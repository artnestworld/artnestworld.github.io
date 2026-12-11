// Central content for ArtNestWorld. Edit copy, links and artwork here.

const ig = (handle: string) => `https://www.instagram.com/${handle}/`;

export const instagram = ig('sandeepa_vithanage'); // the artist
export const studio = 'https://www.artosanstudio.com/';
export const social = {
  artist: { name: 'Sandeepa Vithanage', handle: 'sandeepa_vithanage', url: instagram },
  stay: { name: 'ArtNEST Gallery Stay', handle: 'artnest.gallefort', url: ig('artnest.gallefort') },
  cafe: { name: 'ArtNEST Café & Bakery', handle: 'artnest.art.cafebakery', url: ig('artnest.art.cafebakery') },
  imagine: { name: 'IMAGINE island prints', handle: 'island.imagine', url: ig('island.imagine') },
};

// Art'o'San galleries, from their Instagram bios.
export const galleries = [
  { name: 'Art’o’San Studio Gallery', place: 'In the heart of Galle Fort', hours: '8 am – 9 pm', url: ig('gallefort.gallery.artosan') },
  { name: 'Art’o’San Gallery Colombo', place: 'Luna Mews, Ward Place', hours: '8 am – 9 pm', url: ig('colombo.gallery.artosan') },
];

// Reels from @artnest.art.cafebakery shown on the Café page. Add or swap codes
// from a reel's link: instagram.com/reel/<code>/
// Some reels (often ones with licensed music) only say "Watch on Instagram" when
// embedded and won't play on the page; leave those out. Dgs34NFyk1Z is one.
export const cafeReels = ['DgjrfMmhaBA', 'Df7dzdfOZrT', 'Df5fnNCzVTl'];

// Artworks by Sandeepa Vithanage, from his Art'o'San Studio site, self-hosted in
// public/art/ at two widths each (<name>-1000.jpg and <name>-1800.jpg).
// Pass the real pixel widths when a file is narrower than its name (portrait work).
const local = (name: string, small = 1000, large = 1800) => ({
  src: `/art/${name}-1000.jpg`,
  srcSet: `/art/${name}-1000.jpg ${small}w, /art/${name}-1800.jpg ${large}w`,
});

// `title` only where the artist's own site gives one; `alt` describes the picture.
export type Art = { src: string; srcSet: string; title?: string; alt: string };

export const art = {
  doorway: { ...local('doorway'), alt: 'A green doorway half hidden by trees, with a figure on the path' },
  bicycle: { ...local('bicycle'), title: 'Red Bicycle', alt: 'Two cyclists passing red-and-white striped columns' },
  mannar: { ...local('mannar'), title: 'Mannar', alt: 'An aerial ink-and-wash drawing of Mannar fort and the town around it' },
  mosque: { ...local('mosque'), title: 'Red Mosque', alt: 'The red-and-white striped Red Mosque in Pettah, Colombo, with a tuk-tuk and street life' },
  manthri: { ...local('manthri'), title: 'Manthri Manai', alt: 'An old stone palace under a watercolour sky, with cattle and a cyclist in front' },
  arches: { ...local('arches', 700, 1260), alt: 'A loose sketch of arched windows above a curving stair' },
  boats: { ...local('boats'), alt: 'Rows of blue fishing boats pulled up on a beach below palm trees' },
} satisfies Record<string, Art>;

export type StreamSlug = 'stay' | 'cafe' | 'walks';

export const streams: {
  slug: StreamSlug; numeral: string; name: string; line: string; art: Art; follow: { name: string; handle: string; url: string };
  title: string; /* wrap words in *stars* for the brush highlight */ intro: string; body: string; notes: [string, string][];
}[] = [
  {
    slug: 'stay', numeral: 'i', name: 'Stay', line: 'An artist’s retreat in Galle Fort.', art: art.doorway, follow: social.stay,
    title: 'A slower kind of *stay.*',
    intro: 'ArtNEST Gallery Stay: an artist’s retreat on Pedlar’s Street, in the heart of historic Galle Fort.',
    body: 'Unpack, open the windows and settle into a quieter rhythm. A stay shaped by an architect’s eye, with art on the walls and corners made for reading, resting and doing nothing much at all.',
    notes: [['Pedlar’s Street', 'Step straight out into the old streets, cafés and ramparts of Galle Fort.'], ['Art all around', 'Work by Sandeepa Vithanage, living where you live.'], ['Your own pace', 'Stay a night or a while. Slow mornings are encouraged.']],
  },
  {
    slug: 'cafe', numeral: 'ii', name: 'Café', line: 'An art interactive café & bakery.', art: art.bicycle, follow: social.cafe,
    title: 'Sip. Sketch. *Stay a while.*',
    intro: 'An art interactive café and bakery inside the Art’o’San Studio Gallery, Galle Fort.',
    body: 'Fresh bakes, coffee and brunch, with a little creative freedom on the side. Bring a sketchbook, or just a pencil. Draw your cup, the street outside or the person across the table. Nobody is grading.',
    notes: [['Something to savour', 'Fresh bakes, coffee and brunch, and time to linger over all three.'], ['Something to make', 'Create, connect, unwind. Every skill level welcome.'], ['Something to leave', 'Snap your sketch and pin it to the wall before you go.']],
  },
  {
    slug: 'walks', numeral: 'iii', name: 'Walks', line: 'See the fort like an artist.', art: art.mannar, follow: social.artist,
    title: 'Wander with a *pencil.*',
    intro: 'Sketchwalks through streets you thought you already knew.',
    body: 'Walk slowly with an artist and architect. Stop at the doorways, rooflines and small details most people pass by, and learn to catch them in a few quick lines.',
    notes: [['Look first', 'Learn to notice proportion, light and the stories buildings tell.'], ['Draw quickly', 'Loose, honest sketches. Speed matters more than perfection.'], ['Keep the page', 'Leave with a sketchbook full of the places you walked.']],
  },
];
