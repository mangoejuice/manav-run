---
name: post
description: Scaffold a new race write-up, blog post or photo set for manav.run — asks which one, collects the metadata, creates the markdown file (and registry entry / GPX for races) or adds a Cloudinary folder to photo_sets.json, then points at what to do next. Use when the user wants to add, start, or create a new race, blog post or photo set.
---

# New race, blog post or photo set

Creates the boilerplate for a race write-up or a blog post, then hands the user
the markdown file to write in; or adds a photo set from Cloudinary. Work from the repo root.

## 1. Ask what they're creating

Use AskUserQuestion: **Race** (a race report with a GPX route, listed in the
race registry), **Blog post** (a post under the Blog tab) or **Photo set**
(photos already uploaded to a Cloudinary folder, shown on the Photography
page and in the home feed).

Then collect the details below in **one** AskUserQuestion call where possible.
Offer the derived defaults as the recommended option so the user can accept
them; they can type their own via "Other". Don't ask for anything you can derive.

## 2a. Race

If the race is on Strava, it can be added from there instead: tag the run as
a Race on Strava (Edit activity → Run type → Race), then run
`npm run race-sync`. It writes the GPX, registry entry, stub page and stats
in one go, as a draft, naming it from the Strava title, so rename it (page
title, registry `children`, and slug if needed) to the official name. The daily
Strava workflow does the same and opens a pull request. Use the steps below
for races that aren't on Strava, or when the user has a GPX file to hand.

Collect:
- **Race name** — official name, e.g. "Jersey City Half Marathon". Becomes the
  page title and the registry `children`.
- **Date** — YYYY-MM-DD.
- **Slug** — default `<date>-<short-kebab-name>`, matching existing ids like
  `2026-04-19-jersey-city-half` or `2025-11-02-nyc-marathon` (short form:
  `half`, `marathon`, `5k`, `10k`, `4m`...). Becomes the id, the page's
  filename and the URL (`/running/<slug>`).
- **GPX file** — path to the exported .gpx (e.g. in ~/Downloads), or "later".

Check before writing anything:
- `pages/running/<slug>.md` must not exist, and the slug/date must not already be in
  `race_registry.ts`.
- If a GPX path was given, it must exist and contain `<trkpt`.

Create:

1. **GPX** (if given): copy to `public/gpx-files/<Name>.gpx`, where `<Name>` is
   the race name in the existing style — words joined by underscores, no
   punctuation, e.g. `Jersey_City_Half_Marathon.gpx`, `NYC_Marathon.gpx`. Don't
   overwrite an existing file; pick another name instead. If "later", still
   choose this filename for the registry and tell the user where to drop it.

2. **Registry**: add an entry to `race_registry.ts`:
   ```ts
   {
       id: '<slug>',
       href: '/running/<slug>',
       children: '<Race name>',
       gpxfile: '<Name>.gpx',
       date: '<YYYY-MM-DD>'
   },
   ```
   - Put it in the `links` of the group whose `title` is the race's year.
     If there's no group for that year, add `{ title: '<year>', links: [...] }`
     in the right place — groups are newest year first.
   - Within a group, entries are newest first; insert by date.
   - Match the file's 4-space indentation and trailing commas.
   - Add `draft: true` (after `date`, with a comma after the date) to keep the
     race off the site until the write-up is ready: drafts show in
     `npm run dev` only, and their page 404s in production. Ask whether it
     should start as a draft (default yes); remove the line to publish.

3. **Page**: `pages/running/<slug>.md`:
   ```md
   ---
   title: <Race name>
   ---

   # {% $markdoc.frontmatter.title %}

   ### Training

   ### Race day
   ```

4. **Stats** (if the GPX was copied): run `npm run race-stats` so
   `race_stats.json` picks up distance, time and pace for the Running page.
   If "later", remind them to run it after adding the file.

Images for the write-up go in `public/images/` and are embedded with
`{% docimage title="..." src="/images/<file>" width=550 height=300 style="center" %} {% /docimage %}`.

## 2b. Blog post

Collect:
- **Title**.
- **Date** — default today (YYYY-MM-DD, local time).
- **Slug** — default the title in kebab-case, no date (e.g. "Why I switched to
  Hanson's" → `why-i-switched-to-hansons`). The URL is `/blog/<slug>`.
- **Description** — optional one-liner for link previews.
- **Draft?** — default yes. Drafts only show in `npm run dev`.

Check `content/blog/<slug>.md` doesn't already exist. Create `content/blog/`
if needed (git doesn't keep it while empty).

Create `content/blog/<slug>.md` (leave out the `description` line if there's
none, and the `draft` line if it isn't a draft):
```md
---
title: <Title>
date: <YYYY-MM-DD>
description: <Description>
draft: true
---

Start writing here.
```

Posts are Markdoc: `{% callout title="..." %}...{% /callout %}` and
`docimage` work as on race pages; put images in `public/images/blog/<slug>/`.
Footnotes go inline, right after the text they annotate, and show in the
margin on wide screens (tap-to-open on phones):
`Some claim.{% footnote %}The aside, *markdown* ok.{% /footnote %} More text.`

## 2c. Photo set

Photos are hosted on Cloudinary (cloud `haavntfe`); `photo_sets.json` records
each photo's public ID and size, and `lib/cloudinary.ts` serves them through
`next/image`. The user uploads first, one folder per set.

Collect:
- **Cloudinary folder** — default `photos/<YYYY-MM-DD>-<slug>`, e.g.
  `photos/2026-02-08-ferry`. The last segment becomes the set id.
- **Title** — shown on hover on the wall and in the home feed.
- **Date** — YYYY-MM-DD; where the set sorts on the wall and in the feed.

Check `.env.local` has `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`
(`grep -c '^CLOUDINARY_API_' .env.local` should print 2 — never print the
values). If not, tell the user to add them from Cloudinary's Settings → API
Keys, and stop.

Run `npm run photo-set -- <folder> "<title>" <date>`. It lists the folder,
sorts photos by filename, and adds or updates the set (keeping any alt text);
the first real set also removes the placeholder sets. If it finds no images,
show its message and check the folder name with the user.

Photos are ordered by filename, so suggest naming uploads `01`, `02`... to
control order. Alt text can be filled in on each photo's `alt` field in
`photo_sets.json`; it's kept when the script is re-run.

## 3. Start the dev server

Make sure a dev server is running so the page can be previewed:

- If something is already listening on port 3000
  (`lsof -iTCP:3000 -sTCP:LISTEN`), reuse it.
- Otherwise start it in the background so it keeps running after this turn:
  `npm run dev`. In a Rex terminal (`$REX_SESSION` set), open it in its own
  window so the user can see the logs:
  `rex window new -s "$REX_SESSION" "Dev server" --focus=false --keep-open -c "$PWD" -- npm run dev`.
  Otherwise run it with Bash's `run_in_background`.
- Wait until the new page returns 200 (`curl -s -o /dev/null -w '%{http_code}' localhost:3000/<path>`,
  polling for up to ~30s) before handing off. If it doesn't, show the error
  from the server output.

## 4. Hand off

Finish with a short summary:
- Every file created or changed, as clickable paths — for a race or post, **the markdown file
  first**, called out as where to write, with a line number pointing at where
  the body starts (the blank line under `### Training` for a race; the
  "Start writing here." line for a post), e.g. `pages/running/<slug>.md:8`.
- The preview URL, now live: `http://localhost:3000/running/<slug>`,
  `http://localhost:3000/blog/<slug>` or `http://localhost:3000/photography`, and where the dev server is running
  (reused, Rex window, or background task).
- Any follow-up left (drop in the GPX + `npm run race-stats`; remove
  `draft` from the post's frontmatter or the race's registry entry when
  ready to publish).

Don't commit; the user will commit when the write-up or photo set is ready.
