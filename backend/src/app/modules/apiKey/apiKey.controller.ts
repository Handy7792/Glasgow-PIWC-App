import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { ApiKeyService } from './apiKey.service';

const createApiKey = catchAsync(async (req: Request, res: Response) => {
  const result = await ApiKeyService.createApiKey(req.user, req.body);

  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: 'API Key generated successfully. Please copy it now as it will not be shown again.',
    data: result,
  });
});

const getAllApiKeys = catchAsync(async (req: Request, res: Response) => {
  const churchId =
    (req.query.churchId as string) ||
    (req.headers['x-church-id'] as string) ||
    (req.churchId as any)?.toString();
  const result = await ApiKeyService.getAllApiKeys(req.user, churchId);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API keys retrieved successfully',
    data: result,
  });
});

const getApiKeyById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ApiKeyService.getApiKeyById(id, req.user);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API key retrieved successfully',
    data: result,
  });
});

const updateApiKey = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ApiKeyService.updateApiKey(id, req.body, req.user);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API key updated successfully',
    data: result,
  });
});

const deleteApiKey = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ApiKeyService.deleteApiKey(id, req.user);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API key deleted successfully',
    data: result,
  });
});

const regenerateApiKey = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ApiKeyService.regenerateApiKey(id, req.user);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API key regenerated successfully. Please copy your new key now.',
    data: result,
  });
});

const getApiCatalog = catchAsync(async (req: Request, res: Response) => {
  const result = await ApiKeyService.getApiCatalog();

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API catalog retrieved successfully',
    data: result,
  });
});

const toggleCatalogAccess = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { isPublicApi } = req.body;
  const result = await ApiKeyService.toggleCatalogAccess(id, isPublicApi);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'API endpoint accessibility updated successfully',
    data: result,
  });
});

export const ApiKeyController = {
  createApiKey,
  getAllApiKeys,
  getApiKeyById,
  updateApiKey,
  deleteApiKey,
  regenerateApiKey,
  getApiCatalog,
  toggleCatalogAccess,
};
