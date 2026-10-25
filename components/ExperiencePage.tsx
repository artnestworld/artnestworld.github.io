import Link from 'next/link';
import { ArrowUpRight, ArrowLeft, Check, Coffee, Pencil, Map, Sun } from 'lucide-react';
import { experiences } from '@/components/ExperienceCards';
import { instagram } from '@/components/SiteChrome';
import { InquiryForm } from '@/components/InquiryForm';
import { articles } from '@/lib/articles';
const details = {
 stay: {intro:'Make room for a slower rhythm.',body:'An apartment stay with an artist’s spirit. A place to unpack, pause, and make yourself at home between your adventures.',items:['An apartment to call your own','Artful spaces and quiet corners','Time to explore at your own pace'],heading:'Your next chapter starts here.',note:'Tell us your preferred dates and group size. We’ll help you find out about availability, rates, and the apartment before you book.'},
 cafe: {intro:'A table for your appetite and imagination.',body:'Coffee, conversation, and a little creative freedom. Bring your sketchbook, pick up a pencil, or simply enjoy watching a blank page become something new.',items:['A welcoming space to draw freely','Food, drinks, and unhurried moments','Everyone welcome, whatever your skill'],heading:'Nothing on your page? That’s a start.',note:'There’s no right way to create. Draw your cup, sketch a friend, or let your pencil wander. You’re welcome to make a little art here.'},
 walks: {intro:'See the everyday a little differently.',body:'A walk becomes a story when you take the time to look. Discover sketchwalks, creative wanderings, and notes from the streets that inspire us.',items:['Sketchwalks and creative explorations','Stories from the places we wander','Curiosity over experience, always'],heading:'Notes from the wandering.',note:'A growing journal of small discoveries, fresh perspectives, and things worth stopping for.'}
};
export function ExperiencePage({ type }: { type: keyof typeof details }) {
  const e = experiences.find(experience => experience.slug === type)!;
  const d = details[type];
  const Icon = type === 'stay' ? Sun : type === 'cafe' ? Coffee : Map;
  const anchor = type === 'stay' ? 'enquire' : type === 'walks' ? 'journal' : 'create';
  return <main id="main" className={`site-board experience-board experience-${type}`}>
    <section className={`site-tile experience-heading ${e.color}`}>
      <Link className="back-link" href="/"><ArrowLeft size={15} />Back to the nest</Link>
      <span className="eyebrow">{e.number} / ARTNEST {e.name.toUpperCase()}</span><h1>{e.title}</h1><p>{d.intro}</p>
      <a className="button primary" href={`#${anchor}`}>{type === 'stay' ? 'Enquire about a stay' : type === 'cafe' ? 'Come for the creativity' : 'Explore the journal'}<ArrowUpRight size={17} /></a>
    </section>
    <figure className="site-tile experience-photo"><img src={e.image} alt={`${e.alt} — illustrative photograph`} fetchPriority="high" /><figcaption>{type === 'stay' ? 'stay a little longer' : type === 'cafe' ? 'a coffee & a little art' : 'take a closer look'} ✳</figcaption></figure>
    <section className="site-tile experience-intro"><span className="eyebrow">{e.tag}</span><h2>{d.intro}</h2><p>{d.body}</p></section>
    <div className="site-tile experience-features"><Icon size={29} strokeWidth={1.4} /><ul className="feature-list">{d.items.map(item => <li key={item}><Check size={17} />{item}</li>)}</ul></div>
    <section className="site-tile experience-section-heading" id={anchor}><span className="eyebrow">{type === 'stay' ? 'YOUR LITTLE ESCAPE' : type === 'cafe' ? 'SIP. SKETCH. STAY A WHILE.' : 'FROM THE SKETCHBOOK'}</span><h2>{d.heading}</h2><p>{d.note}</p></section>
    {type === 'stay' ? <section className="site-tile experience-enquiry" aria-label="Stay enquiry"><InquiryForm /></section> : type === 'walks' ? articles.map(article => <Link className="site-tile experience-journal" href={`/walks/${article.slug}/`} key={article.slug}><span className="eyebrow">{article.category} · {article.readTime}</span><h3>{article.title}</h3><p>{article.description}</p><span className="text-link">Read the story <ArrowUpRight size={18} /></span></Link>) : <>
      <article className="site-tile experience-cafe-card"><Coffee size={29} strokeWidth={1.4} /><h3>Something to savour.</h3><p>Make time for food and a drink, then linger over a conversation. Get in touch for the current menu and visiting information.</p><a className="text-link" href={instagram} target="_blank" rel="noreferrer">Ask about the cafe <ArrowUpRight size={17} /></a></article>
      <article className="site-tile experience-cafe-card"><Pencil size={29} strokeWidth={1.4} /><h3>Something to create.</h3><p>Bring your own materials and let your ideas find their way onto the page. A little doodle counts. So does a masterpiece.</p><Link className="text-link" href="/your-gallery/">Share it on the wall <ArrowUpRight size={17} /></Link></article>
    </>}
    <nav className="experience-cross-links" aria-label="Explore more of ArtNestWorld">{experiences.filter(experience => experience.slug !== type).map(experience => <Link className={`site-tile experience-cross-link ${experience.color}`} href={`/${experience.slug}/`} key={experience.slug}><div><span className="eyebrow">MORE OF THE NEST</span><span>Explore {experience.name}</span></div><ArrowUpRight size={25} /></Link>)}</nav>
  </main>;
}
