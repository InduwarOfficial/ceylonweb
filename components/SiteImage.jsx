'use client';
import { useEffect, useState } from 'react';
import { defaultImage } from '../lib/siteImages';

// One shared fetch for every picture on the page.
let cache = null;
let pending = null;

function loadOverrides() {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        cache = (d && d.settings && d.settings.ui_images) || {};
        return cache;
      })
      .catch(() => {
        cache = {};
        return cache;
      });
  }
  return pending;
}

export default function SiteImage({ slot, alt = '', className = '', fallback }) {
  const base = fallback || defaultImage(slot);
  const [src, setSrc] = useState(base);

  useEffect(() => {
    let alive = true;
    loadOverrides().then((map) => {
      if (alive && map && map[slot]) setSrc(map[slot]);
    });
    return () => {
      alive = false;
    };
  }, [slot]);

  return <img src={src} alt={alt} className={className} loading="lazy" decoding="async" />;
}
