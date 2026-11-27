import type { ImageLoader } from 'next/image';

// Photos are hosted on Cloudinary, which resizes and converts them, so
// next/image asks it for each width instead of using Vercel's optimizer.
// The cloud name is public; it's in every image URL.
export const CLOUDINARY_CLOUD_NAME = 'haavntfe';

// f_auto picks AVIF/WebP per browser, q_auto:best the compression (the
// plain q_auto default visibly softens smooth skies and water), and c_limit
// shrinks to the requested width without ever upscaling.
export const cloudinaryLoader: ImageLoader = ({ src, width, quality }) =>
  `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_${quality ?? 'auto:best'},c_limit,w_${width}/${src}`;
