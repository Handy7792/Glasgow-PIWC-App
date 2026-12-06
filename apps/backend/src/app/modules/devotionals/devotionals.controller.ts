import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { DevotionalsService } from './devotionals.service';
import { USER_ROLES } from '../../../enums/user';

const getDevotionals = catchAsync(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const isAdmin = req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN' || req.user.role === 'CHURCH_ADMIN');
  const includeDrafts = isAdmin;
  const userId = req.user?.id;
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);

  const result = await DevotionalsService.getDevotionals(page, limit, includeDrafts, userId, churchId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Devotionals retrieved successfully',
    data: result,
  });
});

const getTodayDevotional = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  const result = await DevotionalsService.getTodayDevotional(userId, churchId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Today\'s devotional retrieved successfully',
    data: result,
  });
});

const getDevotionalById = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const result = await DevotionalsService.getDevotionalById(req.params.id, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Devotional retrieved successfully',
    data: result,
  });
});

const markAsRead = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.UNAUTHORIZED,
      message: 'User is not authenticated',
      data: null,
    });
  }

  const result = await DevotionalsService.markAsRead(req.params.id, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.isRead ? 'Marked as read successfully' : 'Marked as unread successfully',
    data: result,
  });
});

const getReadStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = req.query.userId as string;
  if (!userId) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.BAD_REQUEST,
      message: 'userId query parameter is required',
      data: null,
    });
  }

  const result = await DevotionalsService.getReadStatus(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Read status retrieved successfully',
    data: result,
  });
});

const createDevotional = catchAsync(async (req: Request, res: Response) => {
  if (req.churchId && (!req.body.church || req.user?.role !== 'SUPER_ADMIN')) {
    req.body.church = req.churchId;
  }
  const result = await DevotionalsService.createDevotional(req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: 'Devotional created successfully',
    data: result,
  });
});

const updateDevotional = catchAsync(async (req: Request, res: Response) => {
  const result = await DevotionalsService.updateDevotional(req.params.id, req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Devotional updated successfully',
    data: result,
  });
});

const deleteDevotional = catchAsync(async (req: Request, res: Response) => {
  const result = await DevotionalsService.deleteDevotional(req.params.id);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Devotional deleted successfully',
    data: result,
  });
});

const getStats = catchAsync(async (req: Request, res: Response) => {
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  const result = await DevotionalsService.getStats(churchId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Stats retrieved successfully',
    data: result,
  });
});

const getProfileDevotionalSummary = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.UNAUTHORIZED,
      message: 'User is not authenticated',
      data: null,
    });
  }

  const result = await DevotionalsService.getProfileDevotionalSummary(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: 'Profile devotional summary retrieved successfully',
    data: result,
  });
});

export const DevotionalsController = {
  getDevotionals,
  getTodayDevotional,
  getDevotionalById,
  markAsRead,
  getReadStatus,
  createDevotional,
  updateDevotional,
  deleteDevotional,
  getStats,
  getProfileDevotionalSummary,
};
