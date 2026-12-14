// Every race, grouped by year (newest first). A race with `draft: true` only
// shows in `next dev`: production leaves it out of every list, and
// next.config.ts makes its page 404, until the flag is removed.
export interface Race {
    id: string;
    href: string;
    children: string;
    gpxfile: string;
    date: string;
    draft?: boolean;
}

const items: { title: string; links: Race[] }[] = [
    {
        title: '2026',
        links: [
            {
                id: '2026-12-13-big-apple-half',
                href: '/running/2026-12-13-big-apple-half',
                children: 'NYCRUNS Big Apple Half Marathon',
                gpxfile: 'Big_Apple_Half.gpx',
                date: '2026-12-13',
                draft: true
            },
            {
                id: '2026-04-19-jersey-city-half',
                href: '/running/2026-04-19-jersey-city-half',
                children: 'Jersey City Half Marathon',
                gpxfile: 'Jersey_City_Half_Marathon.gpx',
                date: '2026-04-19'
            },
        ]
    },
    {
        title: '2025',
        links: [
            {
                id: '2025-11-02-nyc-marathon',
                href: '/running/2025-11-02-nyc-marathon',
                children: 'TCS New York City Marathon',
                gpxfile: 'NYC_Marathon.gpx',
                date: '2025-11-02'
            },
            {
                id: '2025-06-29-achilles-4m',
                href: '/running/2025-06-29-achilles-4m',
                children: 'Achilles Hope & Possibility 4M',
                gpxfile: 'Achilles_4M.gpx',
                date: '2025-06-29'
            },
            {
                id: '2025-06-28-lgbt-4m',
                href: '/running/2025-06-28-lgbt-4m',
                children: 'Front Runners New York LGBT Pride Run 4M',
                gpxfile: 'Front_Runners_LGBT_Pride_Run.gpx',
                date: '2025-06-28'
            },
            {
                id: '2025-06-14-citizens-queens-10k',
                href: '/running/2025-06-14-citizens-queens-10k',
                children: 'Citizens Queens 10k',
                gpxfile: '2025_Citizen_Queens_10k.gpx',
                date: '2025-06-14'
            },
            {
                id: '2025-05-03-mindful-5k',
                href: '/running/2025-05-03-mindful-5k',
                children: 'Mindful 5K',
                gpxfile: 'Mindful_5k.gpx',
                date: '2025-05-03'
            },
            {
                id: '2025-03-16-united-half',
                href: '/running/2025-03-16-united-half',
                children: 'United Airlines NYC Half Marathon',
                gpxfile: 'United_Airlines_NYC_Half.gpx',
                date: '2025-03-16'
            },
        ]
    },
    {
        title: '2024',
        links: [
            {
                id: '2024-11-02-abbott-5k',
                href: '/running/2024-11-02-abbott-5k',
                children: 'Abbott Dash to the Finish Line 5k',
                gpxfile: 'Abbott_Dash_to_the_Finish_Line_5K.gpx',
                date: '2024-11-02'
            },
            {
                id: '2024-10-13-staten-island-half',
                href: '/running/2024-10-13-staten-island-half',
                children: 'Staten Island Half Marathon',
                gpxfile: 'Staten_Island_Half.gpx',
                date: '2024-10-13'
            },
            {
                id: '2024-09-22-bronx-10m',
                href: '/running/2024-09-22-bronx-10m',
                children: 'New Balance Bronx 10M',
                gpxfile: 'New_Balance_Bronx_10M.gpx',
                date: '2024-09-22'
            },
            {
                id: '2024-08-10-percy-sutton-5k',
                href: '/running/2024-08-10-percy-sutton-5k',
                children: 'Percy Sutton Harlem 5k',
                gpxfile: 'Percy_Sutton_Harlem_5k.gpx',
                date: '2024-08-10'
            },
            {
                id: '2024-06-15-citizens-queens-10k',
                href: '/running/2024-06-15-citizens-queens-10k',
                children: 'Citizens Queens 10k',
                gpxfile: 'Citizens_Queens_10k.gpx',
                date: '2024-06-15'
            },
            {
                id: '2024-05-18-brooklyn-half',
                href: '/running/2024-05-18-brooklyn-half',
                children: 'RBC Brooklyn Half',
                gpxfile: 'RBC_Brooklyn_Half.gpx',
                date: '2024-05-18'
            },
            {
                id: '2024-03-03-wash-heights-5k',
                href: '/running/2024-03-03-wash-heights-5k',
                children: 'Washington Heights Salsa, Blues, and Shamrocks 5K',
                gpxfile: 'Washington_Heights_5K.gpx',
                date: '2024-03-03'
            },
            {
                id: '2024-02-24-al-gordon-4m',
                href: '/running/2024-02-24-al-gordon-4m',
                children: 'Al Gordon 4M',
                gpxfile: 'Al_Gordon_4M.gpx',
                date: '2024-02-24'
            },
        ]
    },
];

const showDrafts = process.env.NODE_ENV !== 'production';

const published = items
    .map((year) => ({ ...year, links: year.links.filter((race) => showDrafts || !race.draft) }))
    .filter((year) => year.links.length > 0);

export default published;

// Every race to show, flattened out of the year groups.
export const allRaces = published.flatMap((year) => year.links);

// Drafts, whatever the environment; next.config.ts hides their pages.
export const draftRaces = items.flatMap((year) => year.links).filter((race) => race.draft);
