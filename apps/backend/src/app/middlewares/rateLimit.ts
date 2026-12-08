import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import ApiError from '../../errors/ApiError';

type Options = {
  /** Length of the counting window in milliseconds. */
  windowMs: number;
  /** Requests allowed per key inside one window. */
  max: number;
  /** Separates the counters of different routes. */
  name: string;
  message?: string;
  /** Count per IP only, ignoring the email in the body. */
  ipOnly?: boolean;
};

type Bucket = { count: number; resetAt: number };

/**
 * Small in-memory fixed-window rate limiter (no extra dependency).
 *
 * The key is the client IP plus the email in the body, when there is one.
 * Including the email means many people behind one church Wi-Fi do not
 * share a single counter, while guessing codes for one account is still
 * throttled. Counters live in this process, which is fine for the single
 * PM2 instance this app runs as.
 */
const rateLimit = ({ windowMs, max, name, message, ipOnly }: Options) => {
  const buckets = new Map<string, Bucket>();

  // Drop expired counters so the map does not grow without bound.
  setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, windowMs).unref();

  return (req: Request, _res: Response, next: NextFunction) => {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const key = ipOnly ? `${name}:${req.ip}` : `${name}:${req.ip}:${email}`;
    const now = Date.now();

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (bucket.count > max) {
      const minutes = Math.ceil((bucket.resetAt - now) / 60000);
      return next(
        new ApiError(
          StatusCodes.TOO_MANY_REQUESTS,
          message || `Too many attempts. Please try again in ${minutes} minute(s).`
        )
      );
    }
    next();
  };
};

export default rateLimit;
