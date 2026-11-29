import React from 'react';
import Head from 'next/head';
import { renderers } from '@markdoc/markdoc';
import type { GetServerSideProps } from 'next';
import { getPost, type Post } from '../../lib/blog';
import { BLOG_COMPONENTS } from '../../markdoc/schema';
import { formatLongDate } from '../../utils/formatDate';

import styles from './post.module.scss';

interface PostProps {
  post: Post;
}

// 404 unless the post exists (drafts only in dev).
export const getServerSideProps: GetServerSideProps<PostProps> = async ({ params }) => {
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
