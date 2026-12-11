import Link from 'next/link';
import { Artwork, Wash } from '@/components/Artwork';
import { InquiryForm } from '@/components/InquiryForm';
import { articles } from '@/lib/articles';
import { cafeReels, galleries, streams, type StreamSlug } from '@/lib/site';

const washColor: Record<StreamSlug, string> = { stay: 'var(--sage)', cafe: 'var(--red)', walks: 'var(--ochre)' };

export function StreamPage({ slug }: { slug: StreamSlug }) {
  const stream = streams.find(s => s.slug === slug)!;
  const others = streams.filter(s => s.slug !== slug);
  return <main id="main" className={`stream stream-${slug}`}>
    <section className="stream-hero">
      <div className="stream-heading">
        <Wash id={`wash-${slug}`} color={washColor[slug]} seed={slug.length * 5} className="stream-wash" />
        <span className="label">{stream.numeral}. ArtNest {stream.name}</span>
        <h1>{stream.title.split('*').map((part, i) => i % 2 ? <em key={i}>{part}</em> : part)}</h1>
        <p className="lede">{stream.intro}</p>
        <a className="ink-link follow" href={stream.follow.url} target="_blank" rel="noreferrer">@{stream.follow.handle} on Instagram ↗</a>
      </div>
      <Artwork art={stream.art} eager caption sizes="(max-width: 860px) 100vw, 60vw" className="stream-art" />
    </section>

    <section className="stream-body">
      <p className="stream-text">{stream.body}</p>
      <ol className="notes">
        {stream.notes.map(([title, text], i) => <li key={title}><span className="note-num">0{i + 1}</span><h2>{title}</h2><p>{text}</p></li>)}
      </ol>
    </section>

    {slug === 'stay' && <section className="stream-action" id="enquire" aria-labelledby="enquire-title">
      <div className="action-intro"><span className="label">Enquire</span><h2 id="enquire-title">Tell us when you’d like to come.</h2><p>Write your dates and a few details, then send them to {stream.follow.name} on Instagram. Availability and rates are confirmed personally. This form doesn’t make a booking.</p></div>
      <InquiryForm to={stream.follow} />
    </section>}

    {slug === 'cafe' && <>
      <section className="reels" aria-labelledby="reels-title">
        <div className="reels-head"><span className="label">Lately at the café</span><h2 id="reels-title">From <em>@{stream.follow.handle}</em></h2><a className="ink-link" href={stream.follow.url} target="_blank" rel="noreferrer">See all on Instagram ↗</a></div>
        <div className="reel-row">
          {cafeReels.map((code, i) => <div className="reel" key={code}>
            <div className="reel-crop"><iframe src={`https://www.instagram.com/reel/${code}/embed/`} title={`ArtNEST Café reel ${i + 1}`} loading="lazy" scrolling="no" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <a className="reel-source" href={`https://www.instagram.com/reel/${code}/`} target="_blank" rel="noreferrer">Instagram ↗</a>
          </div>)}
        </div>
      </section>
      <section className="stream-action" aria-labelledby="cafe-title">
        <div className="action-intro"><span className="label">Find us</span><h2 id="cafe-title">Inside the gallery, in the fort.</h2><p>ArtNEST Café &amp; Bakery is inside the {galleries[0].name} in Galle Fort, open {galleries[0].hours}. Finished a drawing at your table? Snap it and pin it to the wall before you go.</p></div>
        <div className="action-links"><Link className="button" href="/your-gallery/?place=ArtNest%20Caf%C3%A9#share-art">Pin your sketch</Link><a className="ink-link" href={stream.follow.url} target="_blank" rel="noreferrer">Message the café ↗</a></div>
      </section>
    </>}

    {slug === 'walks' && <section className="stream-action journal" aria-labelledby="journal-title">
      <div className="action-intro"><span className="label">Sketchbook notes</span><h2 id="journal-title">From the walks.</h2><p>For upcoming walk dates, follow <a href={stream.follow.url} target="_blank" rel="noreferrer">@{stream.follow.handle}</a> on Instagram.</p></div>
      <ul className="journal-list">
        {articles.map(a => <li key={a.slug}><Link href={`/walks/${a.slug}/`}><span className="label">{a.category} · {a.readTime}</span><span className="journal-title">{a.title}</span><span className="journal-desc">{a.description}</span><span className="door-arrow" aria-hidden="true">→</span></Link></li>)}
      </ul>
    </section>}

    <nav className="elsewhere" aria-label="More of ArtNest World">
      <span className="label">Elsewhere in the nest</span>
      <div>{others.map(o => <Link key={o.slug} href={`/${o.slug}/`}><Artwork art={o.art} plain sizes="200px" /><span><span className="door-numeral">{o.numeral}.</span> {o.name}</span><span className="door-arrow" aria-hidden="true">→</span></Link>)}</div>
    </nav>
  </main>;
}
