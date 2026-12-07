import React from 'react';
import Head from 'next/head';
import type { GetStaticProps } from 'next';
import { getPostSummaries, type PostSummary } from '../lib/blog';
import { HomeFeed } from '../components/home/HomeFeed';

interface HomeProps {
  posts: PostSummary[];
}

// Static, with the post list baked in at build time (and re-read on every
// request in dev, so drafts show up there).
export const getStaticProps: GetStaticProps<HomeProps> = async () => ({
  props: { posts: getPostSummaries() },
});

export default function Home({ posts }: HomeProps) {
  return (
    <article>
      <Head>
        <title>manav.run</title>
        <meta name="title" content="manav.run" />
        <meta name="description" content="run baby run" />
      </Head>
      <h1 id="manav.run" className="heading">manav.run</h1>
      <HomeFeed posts={posts} />
    </article>
  );
}
