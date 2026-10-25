import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { articles } from '@/lib/articles';
import { instagram } from '@/components/SiteChrome';
export function generateStaticParams() { return articles.map(article => ({ slug: article.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return { title: articles.find(article => article.slug === slug)?.title || 'Story' }; }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articles.find(article => article.slug === slug);
  if (!article) notFound();
  return <main id="main" className="site-board article-board">
    <section className="site-tile journal-title-tile"><Link className="back-link" href="/walks/"><ArrowLeft size={15} />Back to Walks</Link><span className="eyebrow">{article.category} · {article.readTime}</span><h1>{article.title}</h1><p className="article-lead">{article.description}</p></section>
    <div className="site-tile journal-image-tile"><img src="/images/walks.jpg" alt="Green landscape — illustrative photograph" /><span>Take a closer look. ✳</span></div>
    <article className="site-tile journal-body-tile" aria-label={article.title}>{article.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</article>
    <aside className="site-tile journal-invitation"><span className="eyebrow">YOUR NEXT SMALL DISCOVERY</span><h2>A pencil.<br />A page.<br />A little curiosity.</h2><p>Find out about upcoming walks and creative wanderings.</p><a className="text-link" href={instagram} target="_blank" rel="noreferrer">Connect with the artist <ArrowUpRight size={17} /></a><Link className="text-link" href="/your-gallery/">Explore your gallery <ArrowUpRight size={17} /></Link></aside>
  </main>;
}
