import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { Church } from '../modules/church/church.model';
import { jwtHelper } from '../../helpers/jwtHelper';
import config from '../../config';
import { USER_ROLES } from '../../enums/user';
import { getChurchAccess } from '../modules/churchRequest/churchAccess';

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
    // 0. A church admin always works on their own church: a church id sent in
    //    the header or query must not let them reach another church's data.
    const bearer = req.headers.authorization;
    if (bearer && bearer.startsWith('Bearer ')) {
      try {
        const decoded: any = jwtHelper.verifyToken(bearer.split(' ')[1], config.jwt.jwt_secret as string);
        const ownChurch = decoded?.church?._id || decoded?.church;
        if (
          (decoded?.role === USER_ROLES.CHURCH_ADMIN || decoded?.role === USER_ROLES.ADMIN) &&
          ownChurch && Types.ObjectId.isValid(ownChurch)
        ) {
          req.churchId = new Types.ObjectId(ownChurch);
          return next();
        }
        // App members and guests are held to the church saved on their
        // account (chosen once; changes go through an approved request),
        // unless the super admin gave them access to every church.
        if ((decoded?.role === USER_ROLES.USER || decoded?.role === USER_ROLES.GUEST) && decoded?.id) {
          const access = await getChurchAccess(String(decoded.id));
          if (access?.church && !access.allChurchesAccess && Types.ObjectId.isValid(access.church)) {
            req.churchId = new Types.ObjectId(access.church);
            return next();
          }
        }
      } catch (e) {
        // Invalid token: the auth middleware rejects it later
      }
    }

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

    // 2. If Authorization Bearer header is present, decode token to resolve church
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded: any = jwtHelper.verifyToken(token, config.jwt.jwt_secret as string);
        const userChurch = decoded?.church?._id || decoded?.church;
        if (userChurch && Types.ObjectId.isValid(userChurch)) {
          req.churchId = new Types.ObjectId(userChurch);
          return next();
        }
      } catch (e) {
        // Continue if token decode fails; auth middleware handles invalid tokens later
      }
    }

    // 3. Fallback: if req.user is already populated
    const existingUser = (req as any).user;
    if (existingUser && existingUser.church && Types.ObjectId.isValid(existingUser.church)) {
      req.churchId = new Types.ObjectId(existingUser.church);
      return next();
    }

    return next();
  } catch (error) {
    // Non-blocking: continue if resolution encounters an issue
    return next();
  }
};
