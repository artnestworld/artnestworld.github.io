import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Artwork } from '@/components/Artwork';
import { articles } from '@/lib/articles';
import { art, instagram } from '@/lib/site';

export function generateStaticParams() { return articles.map(article => ({ slug: article.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return { title: articles.find(article => article.slug === slug)?.title || 'Story' }; }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articles.find(a => a.slug === slug);
  if (!article) notFound();
  const index = articles.indexOf(article);
  return <main id="main" className="article">
    <header className="article-head">
      <Link className="back" href="/walks/">← Walks</Link>
      <span className="label">{article.category} · {article.readTime}</span>
      <h1>{article.title}</h1>
      <p className="lede">{article.description}</p>
    </header>
    <Artwork art={index % 2 ? art.manthri : art.arches} caption sizes="(max-width: 760px) 100vw, 720px" className="article-art" />
    <div className="article-body">{article.paragraphs.map(p => <p key={p}>{p}</p>)}</div>
    <footer className="article-foot"><a className="ink-link" href={instagram} target="_blank" rel="noreferrer">Upcoming walks on Instagram ↗</a><Link className="ink-link" href="/your-gallery/">Pin your sketch to the wall →</Link></footer>
  </main>;
}
