import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import ApiError from '../../errors/ApiError';
import { USER_ROLES } from '../../enums/user';
import { ApiAccessConfig, ApiKey } from '../modules/apiKey/apiKey.model';
import { hashApiKey } from '../modules/apiKey/apiKey.service';

// Converts an endpoint template like "/api/v1/sermons/:id" to RegExp
const routeToRegex = (endpoint: string): RegExp => {
  const regexStr = endpoint
    .replace(/\/:[^/]+/g, '/[^/]+') // replace :id, :type, etc. with [^/]+
    .replace(/\//g, '\\/');
  return new RegExp(`^${regexStr}$`, 'i');
};

export const verifyApiKeyRequest = async (
  rawKey: string,
  req: Request
): Promise<boolean> => {
  const hashed = hashApiKey(rawKey.trim());
  const apiKey = await ApiKey.findOne({ key: hashed }).populate('createdBy');

  if (!apiKey) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid API Key');
  }

  if (!apiKey.isActive) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'API Key has been disabled');
  }

  if (apiKey.expiresAt && new Date(apiKey.expiresAt) < new Date()) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'API Key has expired');
  }

  // Determine current path without query string
  const currentPath = req.originalUrl.split('?')[0].replace(/\/+$/, '');
  const currentMethod = req.method.toUpperCase();

  // Find matching endpoint in ApiAccessConfig
  const allConfigs = await ApiAccessConfig.find();
  const matchedConfig = allConfigs.find(cfg => {
    if (cfg.method !== currentMethod) return false;
    const regex = routeToRegex(cfg.endpoint.replace(/\/+$/, ''));
    return regex.test(currentPath);
  });

  if (matchedConfig) {
    // Check if endpoint is toggled off by admin
    if (!matchedConfig.isPublicApi) {
      throw new ApiError(
        StatusCodes.FORBIDDEN,
        `Access to endpoint [${currentMethod} ${currentPath}] is currently disabled by administrator`
      );
    }

    // Check key scopes (e.g. ['*'] or ['sermons', 'events'])
    const categoryLower = matchedConfig.category.toLowerCase();
    const hasScope =
      apiKey.scopes.includes('*') ||
      apiKey.scopes.some(s => s.toLowerCase() === categoryLower);

    if (!hasScope) {
      throw new ApiError(
        StatusCodes.FORBIDDEN,
        `This API key does not have permission for the '${matchedConfig.category}' category`
      );
    }
  }

  // Update usage metrics asynchronously
  ApiKey.findByIdAndUpdate(apiKey._id, {
    $inc: { usageCount: 1 },
    $set: { lastUsedAt: new Date() },
  }).exec().catch(() => {});

  // Automatically bind request to church boundary
  if (apiKey.church) {
    req.churchId = apiKey.church;
  }

  // Populate req.user so downstream handlers relying on auth have user info
  const creator = apiKey.createdBy as any;
  req.user = {
    id: creator?._id?.toString() || apiKey._id.toString(),
    _id: creator?._id?.toString() || apiKey._id.toString(),
    email: creator?.email || 'api-key@system.local',
    role: creator?.role || USER_ROLES.CHURCH_ADMIN,
    church: apiKey.church,
  };

  return true;
};

const apiKeyAuth = () => async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawKey =
      (req.headers['x-api-key'] as string) ||
      (req.headers.authorization?.startsWith('ApiKey ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!rawKey) {
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'X-API-Key header or ApiKey token required');
    }

    await verifyApiKeyRequest(rawKey, req);
    next();
  } catch (error) {
    next(error);
  }
};

export default apiKeyAuth;
