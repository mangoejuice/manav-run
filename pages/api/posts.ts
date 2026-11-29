import type { NextApiRequest, NextApiResponse } from 'next';
import { getPostSummaries, type PostSummary } from '../../lib/blog';

// Post list for the home feed, which is statically rendered and can't read the
// filesystem itself.
export default function handler(_req: NextApiRequest, res: NextApiResponse<PostSummary[]>) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json(getPostSummaries());
}
