'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/* ------------------------------------------------------------------
   SectionMotion — keeps the animated candle chart running only for the
   section you can actually see.

   The chart drifts by animating background-position on a full-width
   pseudo element, which repaints a large area on every frame. Running
   that for eight off-screen sections at once was the main reason
   scrolling felt heavy. Now a section gets `.is-live` when it comes
   near the viewport (and loses it when it leaves), so the browser only
   paints one chart at a time.
   ------------------------------------------------------------------ */

export default function SectionMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('.section'));
    if (!sections.length) return undefined;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      sections.forEach((s) => s.classList.remove('is-live'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-live', entry.isIntersecting);
        });
      },
      // start a little early, stop a little late, so nothing pops
      { rootMargin: '220px 0px 220px 0px', threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
