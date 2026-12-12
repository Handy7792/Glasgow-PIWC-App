import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import ApiError from '../../../errors/ApiError';
import { USER_ROLES } from '../../../enums/user';
import { Church } from '../church/church.model';
import { User } from '../user/user.model';
import { NotificationService } from '../notification/notification.service';
import { ChurchRequest, ChurchRequestType } from './churchRequest.model';
import { clearChurchAccess } from './churchAccess';

// Church fields the app needs to switch to a church.
const CHURCH_FIELDS =
  'name slug logo_url cover_image_url address city country contact_email contact_phone website mission_statement vision_statement sunday_service_time isActive isDefault';

const findActiveChurch = async (churchId: unknown) => {
  if (typeof churchId !== 'string' || !Types.ObjectId.isValid(churchId)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Please choose a church');
  }
  const church = await Church.findOne({ _id: churchId, isActive: true }).select(CHURCH_FIELDS).lean();
  if (!church) throw new ApiError(StatusCodes.NOT_FOUND, 'Church not found');
  return church;
};

const getUserOrThrow = async (userId: string) => {
  const user = await User.findById(userId).select('role church allChurchesAccess name email');
  if (!user) throw new ApiError(StatusCodes.NOT_FOUND, 'User not found');
  return user;
};

/** The member's church, whether they may see every church, and open requests. */
const getMyAccess = async (userId: string) => {
  const user = await User.findById(userId)
    .select('role church allChurchesAccess')
    .populate('church', CHURCH_FIELDS)
    .lean();
  if (!user) throw new ApiError(StatusCodes.NOT_FOUND, 'User not found');

  const requests = await ChurchRequest.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('toChurch', 'name slug logo_url city')
    .lean();

  return {
    church: user.church || null,
    allChurchesAccess: user.allChurchesAccess === true,
    canSendRequests: user.role !== USER_ROLES.GUEST,
    pendingRequests: requests.filter((r) => r.status === 'pending'),
    // The newest decided request, so the app can show "approved" / "declined".
    lastDecision: requests.find((r) => r.status === 'approved' || r.status === 'rejected') || null,
  };
};

/**
 * Saves the member's church. The first choice is free; after that only a
 * member with all-churches access can switch (everyone else sends a request).
 */
const setMyChurch = async (userId: string, churchId: unknown) => {
  const user = await getUserOrThrow(userId);
  const church = await findActiveChurch(churchId);

  const current = user.church ? String(user.church) : null;
  if (current && current !== String(church._id) && !user.allChurchesAccess) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      'Your church is already set. Send a request to change it.'
    );
  }
  if (current !== String(church._id)) {
    user.church = church._id as any;
    await user.save();
    clearChurchAccess(userId);
  }
  return getMyAccess(userId);
};

const createRequest = async (
  userId: string,
  payload: { type?: unknown; toChurch?: unknown; reason?: unknown }
) => {
  const user = await getUserOrThrow(userId);
  if (user.role === USER_ROLES.GUEST) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'Please create an account to send a request.');
  }

  const type = payload.type as ChurchRequestType;
  if (type !== 'change' && type !== 'all_access') {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Unknown request type');
  }
  const reason = typeof payload.reason === 'string' ? payload.reason.trim().slice(0, 500) : '';

  let toChurch: any = null;
  if (type === 'change') {
    toChurch = await findActiveChurch(payload.toChurch);
    if (user.church && String(user.church) === String(toChurch._id)) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'You are already in this church.');
    }
  } else if (user.allChurchesAccess) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'You can already see all churches.');
  }

  const open = await ChurchRequest.findOne({ user: userId, type, status: 'pending' });
  if (open) {
    throw new ApiError(StatusCodes.CONFLICT, 'You already have a request waiting for approval.');
  }

  const request = await ChurchRequest.create({
    user: userId,
    type,
    fromChurch: user.church || null,
    toChurch: toChurch?._id || null,
    reason,
  });
  return ChurchRequest.findById(request._id).populate('toChurch', 'name slug logo_url city').lean();
};

const cancelMyRequest = async (userId: string, requestId: string) => {
  const request = await ChurchRequest.findOne({ _id: requestId, user: userId });
  if (!request) throw new ApiError(StatusCodes.NOT_FOUND, 'Request not found');
  if (request.status !== 'pending') {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'This request has already been decided.');
  }
  request.status = 'cancelled';
  await request.save();
  return request;
};

const listRequests = async (query: { status?: string; type?: string; page?: string; limit?: string }) => {
  const filter: any = {};
  if (query.status && ['pending', 'approved', 'rejected', 'cancelled'].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.type === 'change' || query.type === 'all_access') filter.type = query.type;

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const [data, total, pendingCount] = await Promise.all([
    ChurchRequest.find(filter)
      .sort({ status: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email image role church allChurchesAccess')
      .populate('fromChurch', 'name city')
      .populate('toChurch', 'name city')
      .populate('reviewedBy', 'name email')
      .lean(),
    ChurchRequest.countDocuments(filter),
    ChurchRequest.countDocuments({ status: 'pending' }),
  ]);

  return {
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), pendingCount },
    data,
  };
};

const pendingCount = async () => ({ pending: await ChurchRequest.countDocuments({ status: 'pending' }) });

const reviewRequest = async (
  requestId: string,
  reviewerId: string,
  payload: { action?: unknown; note?: unknown }
) => {
  const action = payload.action;
  if (action !== 'approve' && action !== 'reject') {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Action must be approve or reject');
  }
  const note = typeof payload.note === 'string' ? payload.note.trim().slice(0, 500) : '';

  const request = await ChurchRequest.findById(requestId);
  if (!request) throw new ApiError(StatusCodes.NOT_FOUND, 'Request not found');
  if (request.status !== 'pending') {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'This request has already been decided.');
  }

  const user = await User.findById(request.user).select('church allChurchesAccess');
  if (!user) throw new ApiError(StatusCodes.NOT_FOUND, 'The member no longer has an account.');

  let toChurch: any = null;
  if (action === 'approve') {
    if (request.type === 'change') {
      toChurch = await Church.findOne({ _id: request.toChurch, isActive: true }).select('name').lean();
      if (!toChurch) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'The requested church is no longer available.');
      }
      user.church = toChurch._id;
    } else {
      user.allChurchesAccess = true;
    }
    await user.save();
    clearChurchAccess(user._id as any);
  }

  request.status = action === 'approve' ? 'approved' : 'rejected';
  request.reviewedBy = new Types.ObjectId(reviewerId);
  request.reviewedAt = new Date();
  request.reviewNote = note;
  await request.save();

  // Tell the member on their phone.
  const approved = action === 'approve';
  const title = approved
    ? request.type === 'change'
      ? 'Church change approved'
      : 'All churches unlocked'
    : 'Church request declined';
  const body = approved
    ? request.type === 'change'
      ? `You are now part of ${toChurch?.name || 'your new church'} in the app.`
      : 'You can now switch between all churches in the app.'
    : note || 'Your request was not approved. Contact your church for help.';
  try {
    await NotificationService.sendNotificationToUser(String(request.user), {
      title,
      body,
      data: {
        type: 'church_request',
        requestType: request.type,
        status: request.status,
        ...(toChurch ? { churchId: String(toChurch._id) } : {}),
      },
    });
  } catch (err) {
    console.error('Failed to notify member about church request:', err);
  }

  return ChurchRequest.findById(request._id)
    .populate('user', 'name email image role church allChurchesAccess')
    .populate('fromChurch', 'name city')
    .populate('toChurch', 'name city')
    .populate('reviewedBy', 'name email')
    .lean();
};

/** Super admin: grant or remove all-churches access, or move a member. */
const setUserChurchAccess = async (
  userId: string,
  payload: { allChurchesAccess?: unknown; church?: unknown }
) => {
  const user = await User.findById(userId).select('role church allChurchesAccess name email');
  if (!user) throw new ApiError(StatusCodes.NOT_FOUND, 'User not found');
  if (user.role !== USER_ROLES.USER && user.role !== USER_ROLES.GUEST) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Only app members can be changed here.');
  }
  if (typeof payload.allChurchesAccess === 'boolean') {
    user.allChurchesAccess = payload.allChurchesAccess;
  }
  if (payload.church !== undefined) {
    const church = await findActiveChurch(payload.church);
    user.church = church._id as any;
  }
  await user.save();
  clearChurchAccess(userId);
  return User.findById(userId)
    .select('name email role church allChurchesAccess')
    .populate('church', 'name city')
    .lean();
};

export const ChurchRequestService = {
  getMyAccess,
  setMyChurch,
  createRequest,
  cancelMyRequest,
  listRequests,
  pendingCount,
  reviewRequest,
  setUserChurchAccess,
};
