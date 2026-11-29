import React from 'react';
import Head from 'next/head';
import photoSets from '../photo_registry';
import { PhotoWall } from '../components/photos/PhotoWall';

export default function Photography() {
  return (
    <>
      <Head>
        <title>Photography · manav.run</title>
      </Head>
      <PhotoWall sets={photoSets} />
    </>
  );
}
