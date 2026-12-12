import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { ChurchRequestService } from './churchRequest.service';

const userId = (req: Request) => String((req.user as any)?.id);

const getMyAccess = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.getMyAccess(userId(req));
  sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'Church access', data: result });
});

const setMyChurch = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.setMyChurch(userId(req), req.body?.church);
  sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'Church saved', data: result });
});

const createRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.createRequest(userId(req), req.body || {});
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: 'Request sent. You will be notified when it is reviewed.',
    data: result,
  });
});

const cancelMyRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.cancelMyRequest(userId(req), req.params.id);
  sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'Request cancelled', data: result });
});

const listRequests = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.listRequests(req.query as any);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Church requests',
    meta: result.meta as any,
    data: result.data,
  });
});

const pendingCount = catchAsync(async (_req: Request, res: Response) => {
  const result = await ChurchRequestService.pendingCount();
  sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'Pending requests', data: result });
});

const reviewRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.reviewRequest(req.params.id, userId(req), req.body || {});
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: result?.status === 'approved' ? 'Request approved' : 'Request declined',
    data: result,
  });
});

const setUserChurchAccess = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchRequestService.setUserChurchAccess(req.params.userId, req.body || {});
  sendResponse(res, { statusCode: StatusCodes.OK, success: true, message: 'Member updated', data: result });
});

export const ChurchRequestController = {
  getMyAccess,
  setMyChurch,
  createRequest,
  cancelMyRequest,
  listRequests,
  pendingCount,
  reviewRequest,
  setUserChurchAccess,
};
