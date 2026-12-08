'use client';

import { useEffect } from 'react';

/* ------------------------------------------------------------------
   CardTapFX — one delegated listener, every content card.

   Tap any step / why / guide / feedback card and it pops: a 3D lift,
   a coloured glow, an inner ring and a ripple that blooms from the
   exact point you pressed.
   ------------------------------------------------------------------ */

const SELECTOR = '.step-card, .why-card, .guide-card, .fb-card';

export default function CardTapFX() {
  useEffect(() => {
    let timer = 0;
    let current = null;

    const clear = () => {
      if (!current) return;
      current.classList.remove('is-tapped');
      current.querySelectorAll('.tap-ripple, .tap-ring').forEach((n) => n.remove());
      current = null;
    };

    const onDown = (event) => {
      const target = event.target;
      const card = target?.closest ? target.closest(SELECTOR) : null;
      if (!card) return;

      const rect = card.getBoundingClientRect();
      const x = rect.width ? ((event.clientX - rect.left) / rect.width) * 100 : 50;
      const y = rect.height ? ((event.clientY - rect.top) / rect.height) * 100 : 50;

      card.style.setProperty('--tap-x', `${x}%`);
      card.style.setProperty('--tap-y', `${y}%`);

      clear();
      window.clearTimeout(timer);

      const ripple = document.createElement('span');
      ripple.className = 'tap-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      const ring = document.createElement('span');
      ring.className = 'tap-ring';
      ring.setAttribute('aria-hidden', 'true');

      card.append(ripple, ring);
      void card.offsetWidth; // restart the keyframes
      card.classList.add('is-tapped');

      current = card;
      timer = window.setTimeout(clear, 900);
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.clearTimeout(timer);
      clear();
    };
  }, []);

  return null;
}
