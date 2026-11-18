import crypto from 'crypto';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import ApiError from '../../../errors/ApiError';
import { USER_ROLES } from '../../../enums/user';
import { User } from '../user/user.model';
import { Church } from '../church/church.model';
import { IApiAccessConfig, IApiKey } from './apiKey.interface';
import { ApiAccessConfig, ApiKey } from './apiKey.model';

// Helper to hash raw API key with SHA-256
export const hashApiKey = (rawKey: string): string => {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
};

// Helper to generate a new key pair: { rawKey, hashedKey, prefix }
const generateKeyPair = () => {
  const randomSecret = crypto.randomBytes(24).toString('hex');
  const rawKey = `pk_live_${randomSecret}`;
  const prefix = `pk_live_${randomSecret.substring(0, 6)}...${randomSecret.substring(randomSecret.length - 4)}`;
  const hashedKey = hashApiKey(rawKey);

  return { rawKey, prefix, hashedKey };
};

const createApiKey = async (
  user: any,
  payload: { name: string; scopes?: string[]; expiresAt?: string | null; churchId?: string }
): Promise<{ apiKey: IApiKey; rawKey: string }> => {
  if (user.role === USER_ROLES.SUPER_ADMIN) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      'Super Administrators cannot create church API keys. Only local church administrators can create their own church API keys.'
    );
  }

  let targetChurchId = payload.churchId || user.church;

  if (!targetChurchId) {
    const userDoc = await User.findById(user.id);
    if (userDoc?.church) {
      targetChurchId = userDoc.church;
    }
  }

  if (!targetChurchId) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'A church must be associated to generate an API key');
  }

  const { rawKey, prefix, hashedKey } = generateKeyPair();

  const apiKeyDoc = await ApiKey.create({
    name: payload.name,
    key: hashedKey,
    prefix,
    church: new Types.ObjectId(targetChurchId),
    createdBy: new Types.ObjectId(user.id),
    scopes: payload.scopes && payload.scopes.length > 0 ? payload.scopes : ['*'],
    isActive: true,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
  });

  return {
    apiKey: apiKeyDoc,
    rawKey,
  };
};

const getAllApiKeys = async (user: any, filterChurchId?: string): Promise<IApiKey[]> => {
  const query: any = {};

  if (user.role === USER_ROLES.SUPER_ADMIN) {
    // Super admin can see all keys, or optionally filter by church (ObjectId or slug)
    if (filterChurchId) {
      if (Types.ObjectId.isValid(filterChurchId)) {
        query.church = new Types.ObjectId(filterChurchId);
      } else {
        const found = await Church.findOne({ slug: filterChurchId.toLowerCase() }).select('_id');
        if (found) {
          query.church = found._id;
        }
      }
    }
  } else {
    // Church admin sees only their church's keys
    let churchId = user.church || filterChurchId;
    if (churchId && !Types.ObjectId.isValid(churchId)) {
      const found = await Church.findOne({ slug: String(churchId).toLowerCase() }).select('_id');
      if (found) {
        churchId = found._id;
      }
    }
    if (!churchId) {
      return [];
    }
    query.church = new Types.ObjectId(churchId);
  }

  const keys = await ApiKey.find(query)
    .select('-key') // Never return the hashed key
    .populate('createdBy', 'name email role')
    .populate('church', 'name slug logo_url city')
    .sort({ createdAt: -1 });

  return keys;
};

const getApiKeyById = async (id: string, user: any): Promise<IApiKey | null> => {
  const key = await ApiKey.findById(id)
    .select('-key')
    .populate('createdBy', 'name email role')
    .populate('church', 'name slug logo_url city');

  if (!key) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }

  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    if (String(key.church?._id || key.church) !== String(user.church)) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have access to this API key');
    }
  }

  return key;
};

const updateApiKey = async (
  id: string,
  payload: Partial<Pick<IApiKey, 'name' | 'scopes' | 'isActive' | 'expiresAt'>>,
  user: any
): Promise<IApiKey | null> => {
  const existing = await ApiKey.findById(id);
  if (!existing) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }

  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    if (String(existing.church) !== String(user.church)) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to modify this API key');
    }
  }

  const key = await ApiKey.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  })
    .select('-key')
    .populate('church', 'name slug logo_url city');

  return key;
};

const deleteApiKey = async (id: string, user: any): Promise<IApiKey | null> => {
  const existing = await ApiKey.findById(id);
  if (!existing) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }

  // Super Admin can delete any key on the platform for moderation/safety; Church Admin can delete own keys
  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    if (String(existing.church) !== String(user.church)) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to delete this API key');
    }
  }

  const key = await ApiKey.findByIdAndDelete(id).select('-key');
  return key;
};

const regenerateApiKey = async (
  id: string,
  user: any
): Promise<{ apiKey: IApiKey; rawKey: string }> => {
  if (user.role === USER_ROLES.SUPER_ADMIN) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      'Super Administrators cannot regenerate church API keys. Only local church administrators can manage their key secrets.'
    );
  }

  const existing = await ApiKey.findById(id);
  if (!existing) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }

  if (String(existing.church) !== String(user.church)) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to regenerate this API key');
  }

  const { rawKey, prefix, hashedKey } = generateKeyPair();
  existing.key = hashedKey;
  existing.prefix = prefix;
  existing.usageCount = 0;
  existing.lastUsedAt = undefined;
  await existing.save();

  const cleanKey = existing.toObject();
  delete (cleanKey as Partial<IApiKey>).key;

  return {
    apiKey: cleanKey,
    rawKey,
  };
};

// API Catalog service methods
const getApiCatalog = async (): Promise<IApiAccessConfig[]> => {
  const catalog = await ApiAccessConfig.find().sort({ category: 1, name: 1 });
  return catalog;
};

const toggleCatalogAccess = async (
  id: string,
  isPublicApi: boolean
): Promise<IApiAccessConfig | null> => {
  const endpoint = await ApiAccessConfig.findByIdAndUpdate(
    id,
    { isPublicApi },
    { new: true }
  );
  if (!endpoint) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Endpoint config not found');
  }
  return endpoint;
};

export const ApiKeyService = {
  createApiKey,
  getAllApiKeys,
  getApiKeyById,
  updateApiKey,
  deleteApiKey,
  regenerateApiKey,
  getApiCatalog,
  toggleCatalogAccess,
};
