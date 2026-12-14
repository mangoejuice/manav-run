import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Photo, PhotoSet } from '../../photo_registry';
import { formatLongDate } from '../../utils/formatDate';
import { PhotoTile } from './PhotoTile';

import styles from './Lightbox.module.scss';

export interface LightboxItem {
  set: PhotoSet;
  photo: Photo;
}

interface LightboxProps {
  items: LightboxItem[];
  // Index into items, or null when closed.
  index: number | null;
  onChange: (index: number | null) => void;
}

// A swipe past this distance, or a flick faster than this, changes photo.
const SWIPE_PX = 90;
const FLICK_PX_PER_MS = 0.35;
const OUT_MS = 200;
const IN_MS = 260;
// Set once someone has swiped, so the swipe hint stops showing.
const HINT_KEY = 'photos.swiped';

// The card's rendered width (mirrors .layout/.frame in Lightbox.module.scss),
// so the browser fetches a photo no larger than it's shown.
const sizesFor = ({ width, height }: Photo) => {
  const r = width / height;
  return `(max-width: 767px) min(calc(100vw - 3.5rem), calc((100vh - 10.5rem) * ${r})), ` +
    `min(73.5rem, calc(100vw - 11.5rem), calc((100vh - 9.5rem) * ${r}))`;
};

// One photo in a floating card over the dimmed page, opened from the wall. A
// native <dialog> handles Esc, the focus trap and returning focus to the tile.
// Phones swipe up for the next photo and down for the previous one: the card
// follows the finger, flies off, and the next card slides in. Desktop uses
// the side buttons or arrow keys. Either way it loops through the whole wall.
export function Lightbox({ items, index, onChange }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; time: number } | null>(null);
  // The running slide or snap-back, if any; swipes wait for it to finish.
  const animation = useRef<Animation | null>(null);
  // Starts hidden and checks storage after mounting, so the server render and
  // first client render agree. Without storage it shows until the first swipe.
  const [swiped, setSwiped] = useState(true);
  const open = index !== null;
  const hasMany = items.length > 1;
  const wrap = (i: number) => (i + items.length) % items.length;

  const step = (delta: number) => {
    if (index !== null) onChange(wrap(index + delta));
  };

  // Animates the card between two keyframes. With no `from`, it starts
  // wherever a drag left it (and clears the drag's inline styles).
  const animateCard = (to: Keyframe, duration: number, easing: string, from?: Keyframe) => {
    const card = cardRef.current!;
    from ??= { transform: card.style.transform || 'none', opacity: card.style.opacity || '1' };
    card.style.transform = card.style.opacity = '';
    animation.current = card.animate([from, to], { duration, easing });
    return animation.current.finished;
  };

  // Up (delta 1) sends the card off the top and brings the next from below.
  // Closing mid-slide cancels the animation, which rejects and stops here.
  const slide = async (delta: 1 | -1) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      step(delta);
      return;
    }
    try {
      await animateCard({ transform: `translateY(${-delta * 100}vh)`, opacity: 0 }, OUT_MS, 'ease-in');
      flushSync(() => step(delta));
      await animateCard(
        { transform: 'none', opacity: 1 },
        IN_MS,
        'cubic-bezier(0.2, 0.8, 0.2, 1)',
        { transform: `translateY(${delta * 60}vh)`, opacity: 0 },
      );
    } catch {
      // Cancelled by closing.
    } finally {
      animation.current = null;
    }
  };

  const snapBack = () => {
    animateCard({ transform: 'none', opacity: 1 }, 200, 'ease-out')
      .catch(() => {})
      .finally(() => { animation.current = null; });
  };

  useEffect(() => {
    try {
      setSwiped(localStorage.getItem(HINT_KEY) === '1');
    } catch {
      setSwiped(false);
    }
  }, []);

  const markSwiped = () => {
    if (swiped) return;
    setSwiped(true);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // Private mode or blocked storage: the hint comes back next visit.
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    if (!dialog.open) {
      dialog.showModal();
      // showModal focuses the × button, which phones then outline. Focus the
      // dialog instead; Tab still reaches the buttons, with their focus ring.
      dialog.focus();
    }
    return () => {
      animation.current?.cancel();
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const onTouchStart = (e: React.TouchEvent) => {
    if (!hasMany || animation.current) return;
    drag.current = { y: e.touches[0].clientY, time: e.timeStamp };
  };

  // Follows the finger with inline styles; no React state, so no re-renders.
  const onTouchMove = (e: React.TouchEvent) => {
    const card = cardRef.current;
    if (!drag.current || !card) return;
    const dy = e.touches[0].clientY - drag.current.y;
    card.style.transform = `translateY(${dy}px)`;
    card.style.opacity = String(1 - Math.min(Math.abs(dy) / 600, 0.4));
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!drag.current) return;
    const dy = e.changedTouches[0].clientY - drag.current.y;
    const speed = Math.abs(dy) / Math.max(e.timeStamp - drag.current.time, 1);
    drag.current = null;
    if (Math.abs(dy) > SWIPE_PX || (Math.abs(dy) > 20 && speed > FLICK_PX_PER_MS)) {
      markSwiped();
      slide(dy < 0 ? 1 : -1);
    } else if (dy !== 0) {
      snapBack();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
  };

  const current = open ? { item: items[index], position: `${index + 1} / ${items.length}` } : null;
  // The neighbors load out of sight so a swipe never shows an empty card.
  const neighbors = open && hasMany ? [...new Set([wrap(index + 1), wrap(index - 1)])].map((i) => items[i]) : [];

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      tabIndex={-1}
      data-dismiss
      aria-label={current ? `${current.item.set.title}, photo ${current.position}` : undefined}
      onClose={() => onChange(null)}
      onKeyDown={onKeyDown}
      // Clicking anywhere outside the photo and controls closes it.
      onClick={(e) => { if ((e.target as HTMLElement).dataset.dismiss !== undefined) onChange(null); }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      {current && (
        <div className={styles.layout} data-dismiss>
          <figure ref={cardRef} className={styles.card}>
            <PhotoTile
              key={current.item.photo.src}
              photo={current.item.photo}
              sizes={sizesFor(current.item.photo)}
              load="preload"
              className={styles.frame}
            />
            <figcaption className={styles.caption}>
              <span className={styles.title}>{current.item.set.title}</span>
              <span>{formatLongDate(current.item.set.date)}</span>
              {hasMany && <span className={styles.count}>{current.position}</span>}
            </figcaption>
          </figure>

          {neighbors.length > 0 && (
            <div className={styles.preload} aria-hidden="true">
              {neighbors.map(({ photo }) => (
                <PhotoTile key={photo.src} photo={photo} sizes={sizesFor(photo)} load="eager" className={styles.frame} />
              ))}
            </div>
          )}

          <button type="button" className={styles.close} onClick={() => onChange(null)} aria-label="Close">
            ×
          </button>
          {/* Phones only (see .hint): the arrows are hidden there. */}
          {hasMany && !swiped && (
            <div className={styles.hint} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" className={styles.hintArrow}>
                <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Swipe up for next photo
            </div>
          )}
          {hasMany && (
            <>
              <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => step(-1)} aria-label="Previous photo">
                ‹
              </button>
              <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => step(1)} aria-label="Next photo">
                ›
              </button>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
