// Adds races from Strava: every run tagged "Race" there (Edit activity → Run
// type → Race) that isn't in race_registry.ts yet, matched by date. For each
// one it writes
//
//   public/gpx-files/<Name>.gpx       built from the run's GPS track
//   race_registry.ts                  a new entry, under its year
//   pages/running/<slug>.md           a stub for the write-up
//   race_stats.json                   via scripts/race-stats.mjs
//
// New races start as drafts (`draft: true` in the registry), so nothing is
// published until the write-up is done and the flag removed. The name comes
// from the Strava title, so check it (and the slug, which becomes the URL)
// before publishing. Races listed in race-sync-ignore.json
// are skipped. Run with `npm run race-sync`; the daily Strava workflow runs it
// too and opens a pull request when it finds one. Strava credentials: see
// scripts/strava.mjs.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { connect, RUN_TYPES } from './strava.mjs';

const REGISTRY = 'race_registry.ts';
const IGNORE_FILE = 'scripts/race-sync-ignore.json';
const GPX_DIR = 'public/gpx-files';
const PAGES_DIR = 'pages/running';
const RACE_WORKOUT_TYPE = 1;

// race_registry.ts holds year groups of { id, href, children, gpxfile, date,
// draft? }. The `items` array is rewritten from the parsed entries, so check
// nothing else is in there; the code around it is kept as is.
const source = readFileSync(REGISTRY, 'utf8');
const itemsStart = source.indexOf('const items');
const listStart = source.indexOf('= [\n', itemsStart) + 4;
const itemsEnd = source.indexOf('\n];\n', listStart);
const entryPattern = /\{\s*id: '([^']*)',\s*href: '([^']*)',\s*children: '((?:[^'\\]|\\.)*)',\s*gpxfile: '([^']*)',\s*date: '([^']*)'(,\s*draft: true)?\s*\}/g;
const races = [...source.slice(listStart, itemsEnd).matchAll(entryPattern)].map(([, id, href, children, gpxfile, date, draft]) => ({
  id, href, children: children.replace(/\\(.)/g, '$1'), gpxfile, date, draft: Boolean(draft),
}));
if (itemsStart < 0 || itemsEnd < 0 || races.length !== (source.match(/\bid: '/g) ?? []).length) {
  console.error(`${REGISTRY} has a shape this script doesn't recognize; add the race by hand (see /post).`);
  process.exit(1);
}

const ignored = new Set(Object.keys(JSON.parse(readFileSync(IGNORE_FILE, 'utf8'))));
const known = new Set(races.map((race) => race.date));
const since = races.map((race) => race.date).sort()[0];

const strava = await connect();
const found = (await strava.activitiesSince(since)).filter(
  (a) =>
    RUN_TYPES.has(a.sport_type) &&
    a.workout_type === RACE_WORKOUT_TYPE &&
    !known.has(a.start_date_local.slice(0, 10)) &&
    !ignored.has(String(a.id))
);

if (!found.length) {
  console.log('No new races on Strava.');
  process.exit(0);
}

const kebab = (name) => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fileName = (name) => name.replace(/&/g, 'and').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

function toGpx(activity, streams) {
  const start = Date.parse(activity.start_date);
  const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const points = streams.latlng.data.map(([lat, lon], i) => {
    const ele = streams.altitude ? `<ele>${streams.altitude.data[i]}</ele>` : '';
    const time = new Date(start + streams.time.data[i] * 1000).toISOString().replace('.000', '');
    return `   <trkpt lat="${lat}" lon="${lon}">${ele}<time>${time}</time></trkpt>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="manav.run race-sync" xmlns="http://www.topografix.com/GPX/1/1">
 <metadata><time>${activity.start_date}</time></metadata>
 <trk>
  <name>${escape(activity.name)}</name>
  <type>running</type>
  <trkseg>
${points.join('\n')}
  </trkseg>
 </trk>
</gpx>
`;
}

const added = [];
for (const activity of found) {
  const date = activity.start_date_local.slice(0, 10);
  const name = activity.name.trim();
  const id = `${date}-${kebab(name)}`;
  const streams = await strava.get(`/activities/${activity.id}/streams?keys=latlng,altitude,time&key_by_type=true`);
  if (!streams.latlng?.data.length) {
    console.log(`Skipping "${name}" (${date}): it has no GPS track.`);
    continue;
  }

  // Never overwrite an existing GPX (two races can share a name across years).
  let gpxfile = `${fileName(name)}.gpx`;
  if (existsSync(`${GPX_DIR}/${gpxfile}`)) gpxfile = `${fileName(name)}_${date.slice(0, 4)}.gpx`;
  writeFileSync(`${GPX_DIR}/${gpxfile}`, toGpx(activity, streams));

  const page = `${PAGES_DIR}/${id}.md`;
  if (!existsSync(page)) {
    writeFileSync(page, `---\ntitle: ${name}\n---\n\n# {% $markdoc.frontmatter.title %}\n\n### Training\n\n### Race day\n`);
  }

  races.push({ id, href: `/running/${id}`, children: name, gpxfile, date, draft: true });
  added.push({ id, name, date, page, gpxfile, url: `https://www.strava.com/activities/${activity.id}` });
}

// Year groups newest first, races newest first within a year.
const years = [...new Set(races.map((race) => race.date.slice(0, 4)))].sort().reverse();
const quote = (text) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const groups = years.map((year) => {
  const links = races
    .filter((race) => race.date.startsWith(year))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((race) => `            {
                id: ${quote(race.id)},
                href: ${quote(race.href)},
                children: ${quote(race.children)},
                gpxfile: ${quote(race.gpxfile)},
                date: ${quote(race.date)}${race.draft ? ',\n                draft: true' : ''}
            },`);
  return `    {\n        title: '${year}',\n        links: [\n${links.join('\n')}\n        ]\n    },`;
});
writeFileSync(REGISTRY, `${source.slice(0, listStart)}${groups.join('\n')}${source.slice(itemsEnd)}`);

execFileSync('node', ['scripts/race-stats.mjs'], { stdio: 'inherit' });

for (const race of added) {
  console.log(`Added "${race.name}" (${race.date}): /running/${race.id}, ${GPX_DIR}/${race.gpxfile}, ${race.page}`);
}

// For the workflow's pull request.
if (process.env.GITHUB_OUTPUT && added.length) {
  const body = added.map((race) => `- **${race.name}** (${race.date}) → \`/running/${race.id}\`, from ${race.url}`).join('\n');
  appendFileSync(process.env.GITHUB_OUTPUT, `ids=${added.map((race) => race.id).join(' ')}\nnames=${added.map((race) => race.name).join(', ')}\nbody<<EOF\n${body}\nEOF\n`);
}
