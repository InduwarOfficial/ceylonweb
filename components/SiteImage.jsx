'use client';
import { useEffect, useRef, useState } from 'react';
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
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadOverrides().then((map) => {
      if (alive && map && map[slot]) setSrc(map[slot]);
    });
    return () => {
      alive = false;
    };
  }, [slot]);

  // an image that finished loading before hydration never fires onLoad,
  // so check for it once the node is in the DOM
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={`polish-fade${loaded ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
    />
  );
}
