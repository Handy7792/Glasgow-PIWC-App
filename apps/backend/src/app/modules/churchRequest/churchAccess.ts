import NodeCache from 'node-cache';
import { Types } from 'mongoose';
import { User } from '../user/user.model';

/**
 * Which church a member or guest is held to. Read from the database (the
 * sign-in token would be out of date after a change) and cached briefly.
 */
export type ChurchAccess = { church: string | null; allChurchesAccess: boolean };

const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

export const getChurchAccess = async (userId: string): Promise<ChurchAccess | null> => {
  if (!userId || !Types.ObjectId.isValid(userId)) return null;
  const hit = cache.get<ChurchAccess | 'none'>(userId);
  if (hit === 'none') return null;
  if (hit) return hit;

  const user = await User.findById(userId).select('church allChurchesAccess').lean();
  if (!user) {
    cache.set(userId, 'none');
    return null;
  }
  const access: ChurchAccess = {
    church: user.church ? String(user.church) : null,
    allChurchesAccess: user.allChurchesAccess === true,
  };
  cache.set(userId, access);
  return access;
};

/** Call after changing a user's church or access. */
export const clearChurchAccess = (userId: string | Types.ObjectId) => {
  cache.del(String(userId));
};
