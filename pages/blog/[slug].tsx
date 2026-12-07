import React from 'react';
import Head from 'next/head';
import { renderers } from '@markdoc/markdoc';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { getPost, getPostSummaries, type Post } from '../../lib/blog';
import { BLOG_COMPONENTS } from '../../markdoc/schema';
import { formatLongDate } from '../../utils/formatDate';

import styles from './post.module.scss';

interface PostProps {
  post: Post;
}

// Every post is built ahead of time; anything else 404s. Drafts only exist
// in dev, where these run on each request.
export const getStaticPaths: GetStaticPaths = async () => ({
  paths: getPostSummaries().map(({ slug }) => ({ params: { slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<PostProps> = async ({ params }) => {
  const post = getPost(String(params.slug));
  if (!post) {
    return { notFound: true };
  }
  return { props: { post } };
};

export default function BlogPost({ post }: PostProps) {
  return (
    <div className={styles.post}>
      <Head>
        <title>{`${post.title} · manav.run`}</title>
        {post.description && <meta name="description" content={post.description} />}
      </Head>
      <header className={styles.header}>
        <h1 className={styles.title}>{post.title}</h1>
        <time dateTime={post.date} className={styles.date}>{formatLongDate(post.date)}</time>
      </header>
      {renderers.react(post.content, React, { components: BLOG_COMPONENTS })}
    </div>
  );
}
