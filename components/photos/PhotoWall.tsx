import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import type { PhotoSet } from '../../photo_registry';
import { formatDate, formatLongDate } from '../../utils/formatDate';
import { PhotoTile } from './PhotoTile';
import { Lightbox, type LightboxItem } from './Lightbox';

import styles from './PhotoWall.module.scss';

// Masonry wall: 4 columns on desktop, 2 on mobile. Each photo shows its set's
// title and date on hover (desktop); the first photo of a set also gets a
// caption underneath on mobile. Clicking a photo opens it full size, and
// /photography?set=<id> (linked from the home feed) opens that set's first.
export function PhotoWall({ sets }: { sets: PhotoSet[] }) {
  const router = useRouter();

  // Real photos open in the lightbox; placeholders (no src) don't.
  const { tiles, viewable } = useMemo(() => {
    const viewable: LightboxItem[] = [];
    const tiles = sets.flatMap((set) =>
      set.photos.map((photo, i) => {
        const viewIndex = photo.src ? viewable.push({ set, photo }) - 1 : -1;
        return { set, photo, isFirst: i === 0, key: `${set.id}-${i}`, viewIndex };
      })
    );
    return { tiles, viewable };
  }, [sets]);

  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // The page is static, so the query only arrives once the router is ready.
  const { set: setId } = router.query;
  useEffect(() => {
    if (!router.isReady || !setId) return;
    const i = viewable.findIndex(({ set }) => set.id === setId);
    if (i >= 0) setOpenIndex(i);
  }, [router.isReady, setId, viewable]);

  // Closing drops ?set= so a refresh or a later visit doesn't reopen it.
  const onChange = (index: number | null) => {
    setOpenIndex(index);
    if (index === null && router.query.set) {
      router.replace(router.pathname, undefined, { shallow: true, scroll: false });
    }
  };

  return (
    <>
      <div className={styles.wall}>
        {tiles.map(({ set, photo, isFirst, key, viewIndex }, n) => {
          const content = (
            <>
              <PhotoTile photo={photo} alt={n % 2 === 1} sizes="(max-width: 767px) 50vw, 25vw" />
              <div className={styles.overlay} aria-hidden="true">
                <span className={styles.overlayTitle}>{set.title}</span>
                <span className={styles.overlayDate}>{formatLongDate(set.date)}</span>
              </div>
            </>
          );
          return (
            <figure key={key} className={styles.item}>
              {viewIndex >= 0 ? (
                <button
                  type="button"
                  className={`${styles.frame} ${styles.open}`}
                  onClick={() => setOpenIndex(viewIndex)}
                  aria-label={`Open ${photo.alt || set.title} full size`}
                >
                  {content}
                </button>
              ) : (
                <div className={styles.frame}>{content}</div>
              )}
              {isFirst && (
                <figcaption className={styles.caption}>
                  {set.title} · {formatDate(set.date)}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>
      <Lightbox items={viewable} index={openIndex} onChange={onChange} />
    </>
  );
}
