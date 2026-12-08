import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import pick from '../../../shared/pick';
import sendResponse from '../../../shared/sendResponse';
import { ChurchService } from './church.service';

const createChurch = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchService.createChurch(req.body, req.user?.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: 'Church created successfully',
    data: result,
  });
});

const registerChurch = catchAsync(async (req: Request, res: Response) => {
  const result = await ChurchService.registerChurch(req.body, req.user?.role === 'SUPER_ADMIN');
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: 'Church and admin account registered successfully',
    data: result,
  });
});

const getAllChurches = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['searchTerm', 'isActive']);
  const paginationOptions = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await ChurchService.getAllChurches(filters, paginationOptions, req.user?.role === 'SUPER_ADMIN');
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Churches retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getChurchByIdOrSlug = catchAsync(async (req: Request, res: Response) => {
  const { idOrSlug } = req.params;
  const result = await ChurchService.getChurchByIdOrSlug(idOrSlug, req.user?.role === 'SUPER_ADMIN');
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Church details retrieved successfully',
    data: result,
  });
});

const updateChurch = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ChurchService.updateChurch(id, req.body, req.user);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Church updated successfully',
    data: result,
  });
});

const deleteChurch = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ChurchService.deleteChurch(id);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Church deleted successfully',
    data: result,
  });
});

export const ChurchController = {
  createChurch,
  registerChurch,
  getAllChurches,
  getChurchByIdOrSlug,
  updateChurch,
  deleteChurch,
};
