import Link from 'next/link';
export default function NotFound() {
  return <main id="main" className="missing"><span className="label">A small detour</span><h1>This corner hasn’t been drawn yet.</h1><Link className="button" href="/">Back home</Link></main>;
}
