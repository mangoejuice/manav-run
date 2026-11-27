// Adds or updates a photo set in photo_sets.json from a Cloudinary folder:
//
//   npm run photo-set -- <folder> "<title>" <YYYY-MM-DD>
//   npm run photo-set -- photos/2026-02-08-ferry "Ferry" 2026-02-08
//
// Lists the folder's images through the Admin API (sorted by filename) and
// records each one's public ID, width and height, so the photo wall can lay
// out tiles before the images load. Re-running updates the set and keeps any
// alt text already filled in. The first real set replaces the placeholders.
// Needs CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.local.
import { readFileSync, writeFileSync } from 'node:fs';
import { readEnvFile } from './env.mjs';

const CLOUD_NAME = 'haavntfe'; // keep in sync with lib/cloudinary.ts
const DATA_FILE = 'photo_sets.json';

const [folderArg, title, date] = process.argv.slice(2);
if (!folderArg || !title || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
  console.error('Usage: npm run photo-set -- <folder> "<title>" <YYYY-MM-DD>');
  process.exit(1);
}
const folder = folderArg.replace(/^\/+|\/+$/g, '');

const env = { ...readEnvFile(), ...process.env };
const { CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = env;
if (!key || !secret) {
  console.error('Missing CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET in .env.local.');
  process.exit(1);
}
const auth = `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;

async function listPages(path, params) {
  const resources = [];
  let cursor;
  do {
    const query = new URLSearchParams({ ...params, max_results: '500', ...(cursor && { next_cursor: cursor }) });
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${path}?${query}`, {
      headers: { Authorization: auth },
    });
    if (!res.ok) throw new Error(`Cloudinary ${path} returned ${res.status}`);
    const body = await res.json();
    resources.push(...body.resources);
    cursor = body.next_cursor;
  } while (cursor);
  return resources;
}

// Accounts with dynamic folders (the default for new ones) list by asset
// folder; older fixed-folder accounts list by public ID prefix.
async function listFolder() {
  const dynamic = await listPages('resources/by_asset_folder', { asset_folder: folder }).catch(() => []);
  if (dynamic.length) return dynamic;
  return listPages('resources/image/upload', { prefix: `${folder}/` });
}

const resources = (await listFolder()).filter((r) => (r.resource_type ?? 'image') === 'image');
if (!resources.length) {
  console.error(`No images found in Cloudinary folder "${folder}".`);
  process.exit(1);
}

const name = (r) => r.display_name ?? r.public_id.split('/').pop();
resources.sort((a, b) => name(a).localeCompare(name(b), undefined, { numeric: true }));

const sets = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
const id = folder.split('/').pop();
const existing = sets.find((set) => set.id === id);
const altFor = new Map((existing?.photos ?? []).map((p) => [p.src, p.alt]));

const set = {
  id,
  title,
  date,
  photos: resources.map((r) => ({
    src: r.public_id,
    ...(altFor.get(r.public_id) && { alt: altFor.get(r.public_id) }),
    width: r.width,
    height: r.height,
  })),
};

const next = [set, ...sets.filter((s) => s.id !== id && !s.id.startsWith('placeholder-'))]
  .sort((a, b) => b.date.localeCompare(a.date));
writeFileSync(DATA_FILE, `${JSON.stringify(next, null, 2)}\n`);

console.log(`${existing ? 'Updated' : 'Added'} "${title}" (${id}): ${set.photos.length} photo${set.photos.length === 1 ? "" : "s"}.`);
