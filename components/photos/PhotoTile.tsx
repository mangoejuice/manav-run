import React from 'react';
import Image from 'next/image';
import type { Photo } from '../../photo_registry';
import { cloudinaryLoader } from '../../lib/cloudinary';

import styles from './PhotoTile.module.scss';

interface PhotoTileProps {
  photo: Photo;
  // Use the darker placeholder shade (alternated by callers).
  alt?: boolean;
  sizes: string;
  className?: string;
  // 'lazy' (default) waits for the viewport; 'eager' loads now at normal
  // priority (preloading); 'preload' fetches it first (above the fold).
  load?: 'lazy' | 'eager' | 'preload';
}

// One photo, or a gray placeholder box at the photo's aspect ratio. The ratio
// is also exposed as --ratio for callers that size the tile from it.
export function PhotoTile({ photo, alt = false, sizes, className = '', load = 'lazy' }: PhotoTileProps) {
  return (
    <div
      className={`${styles.tile} ${alt ? styles.alt : ''} ${className}`}
      style={{ '--ratio': photo.width / photo.height } as React.CSSProperties}
    >
      {photo.src && (
        <Image
          src={photo.src}
          loader={cloudinaryLoader}
          alt={photo.alt ?? ''}
          fill
          sizes={sizes}
          preload={load === 'preload'}
          loading={load === 'lazy' ? 'lazy' : 'eager'}
          className={styles.image}
        />
      )}
    </div>
  );
}
