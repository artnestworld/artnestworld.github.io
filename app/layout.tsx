import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter_Tight, Tenor_Sans } from 'next/font/google';
import { Header, Footer } from '@/components/SiteChrome';
import { ArrivalFade } from '@/components/ArrivalFade';
import './globals.css';

// Fraunces: reading text, captions and small italic accents.
const serif = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--font-serif', display: 'swap' });
// Tenor Sans: headings. One weight, no italic.
const display = Tenor_Sans({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });
const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://artnestworld.com'),
  title: { default: 'ArtNest World · Stay, Café & Walks', template: '%s · ArtNest World' },
  description: 'A small world by artist and architect Sandeepa Vithanage. Stay in an artist’s home, sketch over coffee at the Art Interactive Café & Bakery, or walk the city with a pencil.',
  openGraph: { siteName: 'ArtNest World', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#f6f3ec' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${display.variable} ${serif.variable} ${sans.variable}`}>
    <body>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      {children}
      <Footer />
      <ArrivalFade />
    </body>
  </html>;
}
