import type { Art } from '@/lib/site';

/** One of the artist's paintings, with a torn-paper edge by default. */
export function Artwork({ art, sizes = '100vw', eager, className = '', plain, caption }: { art: Art; sizes?: string; eager?: boolean; className?: string; plain?: boolean; caption?: boolean }) {
  const img = <img
    className={plain ? 'art-img' : 'art-img deckle'}
    src={art.src}
    srcSet={art.srcSet}
    sizes={sizes}
    alt={`${art.title ? `${art.title}: ` : ''}${art.alt}. Artwork by Sandeepa Vithanage`}
    loading={eager ? 'eager' : 'lazy'}
    fetchPriority={eager ? 'high' : 'auto'}
    decoding="async"
  />;
  if (!caption) return <div className={`artwork ${className}`}>{img}</div>;
  return <figure className={`artwork ${className}`}>{img}<figcaption>{art.title && <><em>{art.title}</em> · </>}Sandeepa Vithanage</figcaption></figure>;
}

/** A loose watercolour wash, drawn with SVG noise so no two edges are straight. */
export function Wash({ id, color = 'var(--red)', seed = 3, className = '' }: { id: string; color?: string; seed?: number; className?: string }) {
  return <svg className={`wash ${className}`} viewBox="0 0 600 400" aria-hidden="true" focusable="false">
    <defs>
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed={seed + 1} result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.15" result="g" />
        <feComposite in="d" in2="g" operator="in" result="grainy" />
        <feGaussianBlur in="grainy" stdDeviation="1.2" />
      </filter>
    </defs>
    <g filter={`url(#${id})`} fill={color}>
      <ellipse cx="300" cy="200" rx="215" ry="125" opacity=".55" />
      <ellipse cx="240" cy="230" rx="120" ry="80" opacity=".35" />
    </g>
  </svg>;
}
