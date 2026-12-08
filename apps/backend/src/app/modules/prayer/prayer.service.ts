import { StatusCodes } from 'http-status-codes';
import { JwtPayload } from 'jsonwebtoken';
import ApiError from '../../../errors/ApiError';
import { IPrayerRequest } from './prayer.interface';
import { PrayerInteraction, PrayerRequest } from './prayer.model';
import { NotificationService } from '../notification/notification.service';

const createRequest = async (
  payload: Partial<IPrayerRequest>,
  user?: JwtPayload
) => {
  if (user) {
    payload.author_user_id = user.id;
  }
  
  const prayer = await PrayerRequest.create(payload);
  return prayer;
};

const REPORT_HIDE_THRESHOLD = 3;

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CHURCH_ADMIN'];

/** Super admin anywhere; a church admin only for their own church's requests. */
const isAdminFor = (user: JwtPayload | undefined, prayer: any) => {
  if (!user || !ADMIN_ROLES.includes(user.role)) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  return !prayer.church || !user.church || String(prayer.church) === String(user.church);
};

const mapPrayerRequest = (prayer: any, is_prayed: boolean = false, forAdmin = false) => ({
  id: prayer._id,
  ...(forAdmin
    ? {
        is_anonymous: prayer.is_anonymous,
        real_author_name: prayer.author_name,
        hidden: !!prayer.hidden,
        report_count: prayer.report_count || 0,
        status: prayer.status,
      }
    : {}),
  author_name: prayer.is_anonymous ? 'Anonymous' : prayer.author_name,
  content: prayer.content,
  pray_count: prayer.pray_count,
  is_prayed,
  createdAt: prayer.createdAt,
});

const getRequests = async (
  page: number = 1,
  limit: number = 10,
  user?: JwtPayload,
  deviceFingerprint?: string,
  churchId?: any
) => {
  const skip = (page - 1) * limit;

  const churchFilter = churchId ? { church: churchId } : {};
  // Admins also see hidden (reported) requests so they can review them
  const forAdmin = !!user && ADMIN_ROLES.includes(user.role);
  const filter: any = { status: 'active', ...churchFilter };
  if (!forAdmin) filter.hidden = { $ne: true };

  const [data, total] = await Promise.all([
    PrayerRequest.find(filter)
      .sort(forAdmin ? { hidden: -1, report_count: -1, createdAt: -1 } : { createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PrayerRequest.countDocuments(filter),
  ]);

  const totalPage = Math.ceil(total / limit);

  let interactionSet = new Set<string>();
  if ((user || deviceFingerprint) && data.length > 0) {
    const query: any = { prayer_request_id: { $in: data.map(p => p._id) } };
    if (user) {
      query.user_id = user.id;
    } else if (deviceFingerprint) {
      query.device_fingerprint = deviceFingerprint;
    }
    const interactions = await PrayerInteraction.find(query).lean();
    interactions.forEach(i => interactionSet.add(i.prayer_request_id.toString()));
  }

  return {
    meta: { page, limit, totalPage, total },
    data: data.map(p => mapPrayerRequest(p, interactionSet.has(p._id.toString()), forAdmin)),
  };
};

const getMyRequests = async (user: JwtPayload) => {
  const data = await PrayerRequest.find({ author_user_id: user.id }).sort({ createdAt: -1 }).lean();
  
  let interactionSet = new Set<string>();
  if (data.length > 0) {
    const interactions = await PrayerInteraction.find({
      prayer_request_id: { $in: data.map(p => p._id) },
      user_id: user.id
    }).lean();
    interactions.forEach(i => interactionSet.add(i.prayer_request_id.toString()));
  }

  return data.map(p => mapPrayerRequest(p, interactionSet.has(p._id.toString())));
};

const getSingleRequest = async (
  id: string,
  user?: JwtPayload,
  deviceFingerprint?: string
) => {
  const data = await PrayerRequest.findById(id).lean();
  if (!data) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Prayer request not found');
  }

  let is_prayed = false;
  if (user || deviceFingerprint) {
    const query: any = { prayer_request_id: id };
    if (user) {
      query.user_id = user.id;
    } else if (deviceFingerprint) {
      query.device_fingerprint = deviceFingerprint;
    }
    const interaction = await PrayerInteraction.findOne(query).lean();
    if (interaction) {
      is_prayed = true;
    }
  }

  return mapPrayerRequest(data, is_prayed);
};

const prayForRequest = async (
  id: string,
  user?: JwtPayload,
  deviceFingerprint?: string
) => {
  const prayer = await PrayerRequest.findById(id);
  if (!prayer) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Prayer request not found');
  }

  // Deduplication check
  const query: any = { prayer_request_id: id };
  if (user) {
    query.user_id = user.id;
  } else if (deviceFingerprint) {
    query.device_fingerprint = deviceFingerprint;
  } else {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Must provide authentication or device fingerprint');
  }

  const existingInteraction = await PrayerInteraction.findOne(query);

  if (!existingInteraction) {
    await PrayerInteraction.create(query);
    prayer.pray_count += 1;
    await prayer.save();

    if (prayer.author_user_id) {
      const isSelfPray = user && prayer.author_user_id.toString() === user.id;
      if (!isSelfPray) {
        const { User } = await import('../user/user.model');
        const author = await User.findById(prayer.author_user_id);
        
        // Only send if the author hasn't turned off prayer notifications
        if (author && author.notificationPreferences?.prayer !== false) {
          NotificationService.sendNotificationToUser(prayer.author_user_id.toString(), {
            title: 'Someone prayed for you 🙏',
            body: 'Someone just prayed for your prayer request.',
            data: { type: 'prayer', prayerId: prayer._id.toString() },
          }).catch(err => console.error('Failed to send prayer notification:', err));
        }
      }
    }
  } else {
    await PrayerInteraction.deleteOne(query);
    prayer.pray_count = Math.max(0, prayer.pray_count - 1);
    await prayer.save();
  }

  return prayer;
};

const updateRequest = async (
  id: string,
  payload: Partial<IPrayerRequest>,
  user?: JwtPayload,
  deviceFingerprint?: string
) => {
  const prayer = await PrayerRequest.findById(id);
  if (!prayer) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Prayer request not found');
  }

  // Authorization check
  const isOwner = user && prayer.author_user_id?.toString() === user.id;
  const isGuestOwner = !prayer.author_user_id && deviceFingerprint && prayer.device_fingerprint === deviceFingerprint;
  const isAdmin = isAdminFor(user, prayer);

  if (!isOwner && !isGuestOwner && !isAdmin) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'You can only update your own prayer requests');
  }

  // Authors edit their words; only an admin can hide or show a request.
  const allowed = isAdmin
    ? ['content', 'is_anonymous', 'author_name', 'status', 'hidden']
    : ['content', 'is_anonymous', 'author_name', 'status'];
  const changes: any = Object.fromEntries(
    Object.entries(payload || {}).filter(([k]) => allowed.includes(k))
  );
  // Showing a request again clears its reports
  if (isAdmin && changes.hidden === false) {
    changes.report_count = 0;
    changes.reports = [];
  }

  const updated = await PrayerRequest.findByIdAndUpdate(id, changes, { new: true });
  return updated;
};

const deleteRequest = async (id: string, user?: JwtPayload, deviceFingerprint?: string) => {
  const prayer = await PrayerRequest.findById(id);
  if (!prayer) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Prayer request not found');
  }

  // Authorization check
  const isOwner = user && prayer.author_user_id?.toString() === user.id;
  const isGuestOwner = !prayer.author_user_id && deviceFingerprint && prayer.device_fingerprint === deviceFingerprint;
  const isAdmin = isAdminFor(user, prayer);

  if (!isOwner && !isGuestOwner && !isAdmin) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'You can only delete your own prayer requests');
  }

  // Hard delete the request and its associated interactions
  await PrayerInteraction.deleteMany({ prayer_request_id: id });
  const deleted = await PrayerRequest.findByIdAndDelete(id);
  return deleted;
};

/**
 * A member reports a request as inappropriate. One report per member or
 * device; after REPORT_HIDE_THRESHOLD reports the request is hidden from the
 * wall until a church admin reviews it.
 */
const reportRequest = async (
  id: string,
  user?: JwtPayload,
  deviceFingerprint?: string,
  reason?: string
) => {
  if (!user && !deviceFingerprint) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Device fingerprint is required');
  }
  const prayer = await PrayerRequest.findById(id).select('+reports');
  if (!prayer) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Prayer request not found');
  }

  const reports: any[] = (prayer as any).reports || [];
  const already = reports.some((r) =>
    user ? String(r.user_id) === String(user.id) : r.device_fingerprint === deviceFingerprint
  );
  if (!already) {
    reports.push({
      user_id: user ? user.id : null,
      device_fingerprint: user ? null : deviceFingerprint,
      reason: (reason || '').slice(0, 300),
      createdAt: new Date(),
    });
    (prayer as any).reports = reports;
    prayer.report_count = reports.length;
    if (reports.length >= REPORT_HIDE_THRESHOLD) prayer.hidden = true;
    await prayer.save();
  }
  return { reported: true };
};

const getStats = async (churchId?: any) => {
  const churchFilter = churchId ? { church: churchId } : {};

  const getScopedPrays = async () => {
    if (!churchId) return PrayerInteraction.countDocuments();
    const churchPrayers = await PrayerRequest.find({ church: churchId }).select('_id').lean();
    if (churchPrayers.length === 0) return 0;
    return PrayerInteraction.countDocuments({ prayer_request_id: { $in: churchPrayers.map((p) => p._id) } });
  };

  const [totalRequests, activeRequests, totalPrays] = await Promise.all([
    PrayerRequest.countDocuments(churchFilter),
    PrayerRequest.countDocuments({ status: 'active', ...churchFilter }),
    getScopedPrays(),
  ]);

  return {
    totalRequests,
    activeRequests,
    totalPrays,
  };
};

export const PrayerService = {
  reportRequest,
  createRequest,
  getRequests,
  getMyRequests,
  getSingleRequest,
  prayForRequest,
  updateRequest,
  deleteRequest,
  getStats,
};
