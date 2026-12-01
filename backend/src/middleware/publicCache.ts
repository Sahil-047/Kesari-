import type { RequestHandler } from "express";

/**
 * Cache headers for public reads. Browsers keep the response briefly; a CDN
 * keeps it for `sMaxAge` and may serve it stale while it refetches. Express
 * adds an ETag, so unchanged payloads come back as 304.
 */
export const publicCache =
  (maxAge = 60, sMaxAge = 300): RequestHandler =>
  (_req, res, next) => {
    res.setHeader("Cache-Control", `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=86400`);
    next();
  };
