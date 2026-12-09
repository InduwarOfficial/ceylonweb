'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

/* ------------------------------------------------------------------
   EventPhotos — the photo set that hangs under an event.

   The thumbnails grow in with a soft stagger, a tap opens the picture
   full screen with a zoom animation, and each photo carries one
   reaction: a like. Members can tap the heart; visitors are asked to
   sign in (the page decides what that means).
   ------------------------------------------------------------------ */

export default function EventPhotos({ photos = [], onNeedsAuth }) {
  const [open, setOpen] = useState(-1);
  const [items, setItems] = useState(photos);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');

  // keep local likes in step when the parent reloads the list
  useEffect(() => {
    setItems(photos);
  }, [photos]);

  const close = useCallback(() => {
    setOpen(-1);
    setNote('');
  }, []);

  const go = useCallback(
    (dir) => {
      setOpen((i) => {
        if (i < 0) return i;
        const next = (i + dir + items.length) % items.length;
        return next;
      });
      setNote('');
    },
    [items.length]
  );

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, close, go]);

  async function like(photo) {
    if (!photo) return;
    setBusy(photo.id);
    setNote('');
    // optimistic: the heart fills the moment it is tapped
    setItems((list) =>
      list.map((p) =>
        p.id === photo.id
          ? { ...p, liked: !p.liked, likes: Math.max(0, (p.likes || 0) + (p.liked ? -1 : 1)) }
          : p
      )
    );
    try {
      const res = await fetch('/api/events/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_id: photo.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // put it back the way it was
        setItems((list) =>
          list.map((p) =>
            p.id === photo.id
              ? { ...p, liked: photo.liked, likes: photo.likes || 0 }
              : p
          )
        );
        if (res.status === 401 && onNeedsAuth) onNeedsAuth();
        setNote(data.error || 'Could not save that like.');
        return;
      }
      setItems((list) =>
        list.map((p) => (p.id === photo.id ? { ...p, liked: data.liked, likes: data.likes } : p))
      );
    } catch {
      setItems((list) =>
        list.map((p) => (p.id === photo.id ? { ...p, liked: photo.liked, likes: photo.likes || 0 } : p))
      );
      setNote('Could not save that like.');
    } finally {
      setBusy('');
    }
  }

  if (!items.length) return null;

  const current = open >= 0 ? items[open] : null;

  return (
    <>
      <div className={`ev-photos${items.length === 1 ? ' is-single' : ''}`}>
        {items.map((photo, i) => (
          <button
            type="button"
            key={photo.id}
            className="ev-photo"
            style={{ animationDelay: `${i * 70}ms` }}
            onClick={() => setOpen(i)}
            aria-label={`Open photo ${i + 1} of ${items.length}`}
          >
            <img src={photo.url} alt="" loading="lazy" decoding="async" />
            <span className="ev-photo-shade" aria-hidden="true" />
            <span
              className={`ev-photo-like${photo.liked ? ' is-liked' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={photo.liked ? 'Unlike this photo' : 'Like this photo'}
              onClick={(e) => {
                e.stopPropagation();
                if (busy === photo.id) return;
                like(photo);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  like(photo);
                }
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 20s-7.4-4.6-7.4-9.4A4.1 4.1 0 0 1 12 8.1a4.1 4.1 0 0 1 7.4 2.5C19.4 15.4 12 20 12 20Z"
                  fill={photo.liked ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
              <b>{photo.likes || 0}</b>
            </span>
          </button>
        ))}
      </div>

      {current &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="ev-light" role="presentation" onClick={close}>
            <button type="button" className="ev-light-close" onClick={close} aria-label="Close">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  className="ev-light-nav is-prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(-1);
                  }}
                  aria-label="Previous photo"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M14.5 5.5 8 12l6.5 6.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className="ev-light-nav is-next"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(1);
                  }}
                  aria-label="Next photo"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M9.5 5.5 16 12l-6.5 6.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </>
            )}

            <figure className="ev-light-figure" onClick={(e) => e.stopPropagation()}>
              <img src={current.url} alt="" key={current.id} />
              <figcaption>
                <button
                  type="button"
                  className={`ev-light-like${current.liked ? ' is-liked' : ''}`}
                  onClick={() => like(current)}
                  disabled={busy === current.id}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 20s-7.4-4.6-7.4-9.4A4.1 4.1 0 0 1 12 8.1a4.1 4.1 0 0 1 7.4 2.5C19.4 15.4 12 20 12 20Z"
                      fill={current.liked ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <b>{current.likes || 0}</b>
                  <span>{current.liked ? 'Liked' : 'Like'}</span>
                </button>
                <span className="ev-light-count">
                  {open + 1} / {items.length}
                </span>
                {note && <span className="ev-light-note">{note}</span>}
              </figcaption>
            </figure>
          </div>,
          document.body
        )}
    </>
  );
}
