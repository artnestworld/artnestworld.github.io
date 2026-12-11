'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/*
  After flying through a door on the homepage, the old page is hidden under
  paper (the `arriving` class on <html>). When the new page is in place this
  fades it in. Ordinary navigation is left alone.
*/
export function ArrivalFade() {
  const path = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('arriving')) return;
    window.scrollTo(0, 0);
    // Swap in one go: the fade's first keyframe is fully transparent, so the
    // page never shows before it starts.
    root.classList.remove('arriving');
    root.classList.add('page-fade');
    const done = window.setTimeout(() => root.classList.remove('page-fade'), 1200);
    return () => window.clearTimeout(done);
  }, [path]);
  return null;
}
