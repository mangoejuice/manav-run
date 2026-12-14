// Pulls runs from Strava and writes run_miles.json: miles per local date
// (YYYY-MM-DD), from Jan 1 of the first race's year. Only dates and miles are
// saved. Run with `npm run strava-sync`, then commit run_miles.json. Strava
// credentials: see scripts/strava.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { connect, METERS_PER_MILE, RUN_TYPES } from './strava.mjs';

const OUT_FILE = 'run_miles.json';

// Same start as the heatmap (utils/heatmapStart.ts): Jan 1 of the first race's year.
const firstYear = [...readFileSync('race_registry.ts', 'utf8').matchAll(/date: '(\d{4})-/g)].map((m) => m[1]).sort()[0];
const since = `${firstYear}-01-01`;

const strava = await connect();
const meters = {};
let runCount = 0;
for (const a of await strava.activitiesSince(since)) {
  const date = a.start_date_local.slice(0, 10); // local wall-clock date
  if (RUN_TYPES.has(a.sport_type) && date >= since) {
    meters[date] = (meters[date] ?? 0) + a.distance;
    runCount++;
  }
}

const miles = Object.fromEntries(
  Object.keys(meters).sort().map((date) => [date, Math.round((meters[date] / METERS_PER_MILE) * 10) / 10])
);
writeFileSync(OUT_FILE, JSON.stringify(miles, null, 2) + '\n');
const total = Math.round(Object.values(miles).reduce((a, b) => a + b, 0));
console.log(`Wrote ${OUT_FILE}: ${runCount} runs on ${Object.keys(miles).length} days since ${since}, ${total} miles.`);
