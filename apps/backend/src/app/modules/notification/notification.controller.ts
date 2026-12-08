import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { NotificationService } from './notification.service';
import ApiError from '../../../errors/ApiError';
import { Church } from '../church/church.model';

const saveDeviceToken = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationService.saveDeviceToken(req.body);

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
