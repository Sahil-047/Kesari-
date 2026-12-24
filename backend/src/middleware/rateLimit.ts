import { HttpStatusCode } from "axios";
import type { RequestHandler } from "express";
import CustomError from "../util/helper/customError.js";

type Options = {
  /** Length of the window, in minutes. */
  minutes: number;
  /** Requests allowed per visitor in one window. */
  max: number;
  /** What the visitor is told once the limit is reached, given the minutes left to wait. */
  message: (minutesLeft: number) => string;
  /** Count only refused requests (a wrong password), so normal use never runs into the limit. */
  failuresOnly?: boolean;
};

/**
 * A fixed-window limit per visitor, kept in memory. The API runs as one process,
 * so one counter is enough; a restart simply starts every visitor afresh.
 */
export function rateLimit({ minutes, max, message, failuresOnly = false }: Options): RequestHandler {
  const windowMs = minutes * 60_000;
  const hits = new Map<string, { count: number; resetAt: number }>();

  // Drops finished windows so the map never grows with one-off visitors.
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    // The visitor's IP; behind the proxy it comes from X-Forwarded-For ("trust proxy" is set).
    const key = req.ip ?? "unknown";
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    if (entry.count >= max) {
      const secondsLeft = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(secondsLeft));
      return next(new CustomError(message(Math.ceil(secondsLeft / 60)), HttpStatusCode.TooManyRequests));
    }

    entry.count += 1;
    if (failuresOnly) {
      const counted = entry;
      res.on("finish", () => {
        if (res.statusCode < 400) counted.count = Math.max(0, counted.count - 1);
      });
    }
    next();
  };
}
