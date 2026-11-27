import data from './photo_sets.json';

export interface Photo {
  // Cloudinary public ID, e.g. 'photos/2026-02-08-ferry/01'. Omit for a gray placeholder.
  src?: string;
  alt?: string;
  width: number;
  height: number;
}

export interface PhotoSet {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  photos: Photo[];
}

// Sets live in photo_sets.json, written by `npm run photo-set` from a
// Cloudinary folder (or by hand). Newest first.
const photoSets: PhotoSet[] = [...data].sort((a, b) => b.date.localeCompare(a.date));

export default photoSets;
