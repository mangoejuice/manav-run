import React from 'react';
import { allRaces } from '../../race_registry';
import photoSets, { type Photo } from '../../photo_registry';
import type { PostSummary } from '../../lib/blog';
import { FeedRow } from './FeedRow';
import { YearFeed } from './YearFeed';

import styles from './HomeFeed.module.scss';

interface FeedEntry {
  id: string;
  date: string;
  title: string;
  href: string;
  photos?: Photo[];
  kind: Kind;
}

type Kind = 'race' | 'post' | 'photos';

// Shown at the end of each row, colored per kind.
const KIND_LABELS: Record<Kind, string> = { race: 'Race', post: 'Post', photos: 'Photos' };

const raceEntries: FeedEntry[] = allRaces.map((race) => ({
  id: race.id,
  date: race.date,
  title: race.children,
  href: race.href,
  kind: 'race',
}));

const photoEntries: FeedEntry[] = photoSets.map((set) => ({
  id: set.id,
  date: set.date,
  title: set.title,
  href: `/photography?set=${set.id}`,
  photos: set.photos,
  kind: 'photos',
}));

// Every race, photo set and blog post. Posts are read from content/blog at
// build time by the home page's getStaticProps.
export function HomeFeed({ posts }: { posts: PostSummary[] }) {
  const postEntries: FeedEntry[] = posts.map(({ slug, date, title, href }) => ({
    id: `post-${slug}`, date, title, href, kind: 'post',
  }));
  const entries = [...raceEntries, ...photoEntries, ...postEntries];

  return (
    <YearFeed
      entries={entries}
      renderRow={({ id, kind, ...entry }) => (
        <FeedRow key={id} {...entry}>
          <span className={`${styles.kind} ${styles[kind]}`}>{KIND_LABELS[kind]}</span>
        </FeedRow>
      )}
    />
  );
}
