// Strava API access shared by strava-sync.mjs and race-sync.mjs.
//
// Needs STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET and STRAVA_REFRESH_TOKEN, from
// .env.local locally (see scripts/strava-auth.mjs) or environment variables in
// CI (.github/workflows/strava-sync.yml). If Strava rotates the refresh token,
// the new one is written back to .env.local; CI just warns.
import { ENV_FILE, readEnvFile, saveRefreshToken } from './env.mjs';

const API = 'https://www.strava.com/api/v3';
const PAGE_SIZE = 200;

export const RUN_TYPES = new Set(['Run', 'TrailRun', 'VirtualRun']);
export const METERS_PER_MILE = 1609.34;

// Signs in and returns a GET helper for the API. Exits with a message on failure.
export async function connect() {
  const fileEnv = readEnvFile();
  const env = { ...process.env, ...fileEnv };
  for (const key of ['STRAVA_CLIENT_ID', 'STRAVA_CLIENT_SECRET', 'STRAVA_REFRESH_TOKEN']) {
    if (!env[key]) {
      console.error(`Missing ${key} (set it in ${ENV_FILE} or the environment). See scripts/strava-auth.mjs.`);
      process.exit(1);
    }
  }

  const tokenRes = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      refresh_token: env.STRAVA_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const token = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error(`Strava token refresh failed (HTTP ${tokenRes.status}). Re-run scripts/strava-auth.mjs.`);
    process.exit(1);
  }
  if (token.refresh_token && token.refresh_token !== env.STRAVA_REFRESH_TOKEN) {
    if (fileEnv.STRAVA_REFRESH_TOKEN) {
      saveRefreshToken(token.refresh_token);
      console.log(`Strava rotated the refresh token; saved the new one to ${ENV_FILE}.`);
    } else {
      // GitHub Actions annotation; the old token may stop working, so refresh the secret.
      console.log('::warning::Strava rotated the refresh token. Run `npm run strava-auth` locally and update the STRAVA_REFRESH_TOKEN secret.');
    }
  }

  async function get(path) {
    const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token.access_token}` } });
    if (!res.ok) {
      // Strava's error body names the problem (e.g. a missing activity:read permission); no secrets in it.
      console.error(`Strava request ${path.split('?')[0]} failed (HTTP ${res.status}): ${await res.text()}`);
      if (res.status === 401) {
        console.error('The refresh token lacks activity access. Use the STRAVA_REFRESH_TOKEN from `npm run strava-auth`, not the token on Strava\'s API settings page.');
      }
      process.exit(1);
    }
    return res.json();
  }

  // Every activity that started on or after `since` (YYYY-MM-DD). `after`
  // filters on UTC start time, so back off a day to keep early-morning local
  // activities; callers filter on start_date_local.
  async function activitiesSince(since) {
    const after = Date.parse(`${since}T00:00:00Z`) / 1000 - 86400;
    const all = [];
    for (let page = 1; ; page++) {
      const activities = await get(`/athlete/activities?after=${after}&per_page=${PAGE_SIZE}&page=${page}`);
      all.push(...activities);
      if (activities.length < PAGE_SIZE) return all;
    }
  }

  return { get, activitiesSince };
}
