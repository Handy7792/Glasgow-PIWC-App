import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { Church } from '../modules/church/church.model';

// Extend Express Request interface locally or attach to req
declare global {
  namespace Express {
    interface Request {
      churchId?: Types.ObjectId;
      churchSlug?: string;
    }
  }
}

// In-memory cache for slug -> ObjectId resolution to avoid repeated DB lookups
const slugCache = new Map<string, Types.ObjectId>();

export const churchContext = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const rawChurchId =
      (req.headers['x-church-id'] as string) ||
      (req.query.churchId as string) ||
      (req.query.church as string);

    // 1. If explicit church header or query param is provided
    if (rawChurchId) {
      const trimmed = rawChurchId.trim();
      if (Types.ObjectId.isValid(trimmed)) {
        req.churchId = new Types.ObjectId(trimmed);
        return next();
      }

      // Check cache by slug
      if (slugCache.has(trimmed.toLowerCase())) {
        req.churchId = slugCache.get(trimmed.toLowerCase());
        req.churchSlug = trimmed.toLowerCase();
        return next();
      }

      // Look up in DB by slug
      const foundChurch = await Church.findOne({ slug: trimmed.toLowerCase() }).select('_id slug');
      if (foundChurch) {
        slugCache.set(foundChurch.slug, foundChurch._id as Types.ObjectId);
        req.churchId = foundChurch._id as Types.ObjectId;
        req.churchSlug = foundChurch.slug;
      }
      return next();
    }

    // 2. If authenticated user has church assigned
    if (req.user && req.user.church && Types.ObjectId.isValid(req.user.church)) {
      req.churchId = new Types.ObjectId(req.user.church);
      return next();
    }

    return next();
  } catch (error) {
    // Non-blocking: continue if resolution encounters an issue
    return next();
  }
};
