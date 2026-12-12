import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { NotificationService } from './notification.service';
import ApiError from '../../../errors/ApiError';
import { Church } from '../church/church.model';

const saveDeviceToken = catchAsync(async (req: Request, res: Response) => {
  // Link the phone to the signed-in member (guests have an account too), so
  // personal notifications such as event reminders reach it.
  const { token } = req.body || {};
  const platform = req.body?.platform || req.body?.deviceType;
  if (typeof token !== 'string' || !token) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Token is required');
  }
  // "unknown" = the phone had no push token yet; nothing to save.
  if (token === 'unknown' || token.length <= 20) {
    return sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'No device token to save', data: null });
  }
  const userId = (req.user as any)?.id;
  const result = await NotificationService.saveDeviceToken({
    token,
    platform: ['android', 'ios', 'web'].includes(platform) ? platform : undefined,
    user: userId || undefined,
  } as any);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Device token saved successfully',
    data: result,
  });
});

const sendNotification = catchAsync(async (req: Request, res: Response) => {
  // A church admin reaches their own church; the super admin's announcements
  // go to every church unless a church id is given in the body.
  const { title, body, data, church } = req.body;
  const churchId =
    req.user?.role === 'SUPER_ADMIN'
      ? (typeof church === 'string' && church !== 'all' ? church : null)
      : req.churchId
        ? String(req.churchId)
        : null;
  if (req.user?.role !== 'SUPER_ADMIN' && !churchId) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'No church selected');
  }
  if (churchId && !(await Church.exists({ _id: churchId, isActive: true }))) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      'This church is waiting for approval. Notifications can be sent once it is approved.'
    );
  }
  const result = await NotificationService.sendNotificationToChurch(churchId, 'custom', { title, body, data });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Notification sent successfully',
    data: result,
  });
});

export const NotificationController = {
  saveDeviceToken,
  sendNotification,
};
