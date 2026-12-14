import type { NextConfig } from 'next';
import withMarkdoc from '@markdoc/next.js';
import { draftRaces } from './race_registry';

const config: NextConfig = {
  pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdoc'],
  // Turbopack only runs the Markdoc loader when a base config exists.
  turbopack: {},
  async redirects() {
    return [
      // Race write-ups moved from /<id> to /running/<id>; keep old links working.
      { source: '/:id(\\d{4}-\\d{2}-\\d{2}-[a-z0-9-]+)', destination: '/running/:id', permanent: true },
    ];
  },
  // Draft race pages are still built (Markdoc pages can't opt out), so in
  // production point their URLs, and the JSON Next.js keeps of each page's
  // content, at a path with no page, which 404s.
  async rewrites() {
    if (process.env.NODE_ENV !== 'production') return [];
    return {
      beforeFiles: draftRaces.flatMap((race) => [
        { source: race.href, destination: '/_draft' },
        { source: `/_next/data/:build${race.href}.json`, destination: '/_draft' },
      ]),
      afterFiles: [],
      fallback: [],
    };
  },
};

// Markdoc options: https://markdoc.io/docs/nextjs#options
export default withMarkdoc()(config);
