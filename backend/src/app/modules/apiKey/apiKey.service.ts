import crypto from 'crypto';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import ApiError from '../../../errors/ApiError';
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
  userId: string | Types.ObjectId,
  payload: { name: string; scopes?: string[]; expiresAt?: string | null }
): Promise<{ apiKey: IApiKey; rawKey: string }> => {
  const { rawKey, prefix, hashedKey } = generateKeyPair();

  const apiKeyDoc = await ApiKey.create({
    name: payload.name,
    key: hashedKey,
    prefix,
    createdBy: new Types.ObjectId(userId),
    scopes: payload.scopes && payload.scopes.length > 0 ? payload.scopes : ['*'],
    isActive: true,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
  });

  return {
    apiKey: apiKeyDoc,
    rawKey,
  };
};

const getAllApiKeys = async (): Promise<IApiKey[]> => {
  const keys = await ApiKey.find()
    .select('-key') // Never return the hashed key
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });
  return keys;
};

const getApiKeyById = async (id: string): Promise<IApiKey | null> => {
  const key = await ApiKey.findById(id)
    .select('-key')
    .populate('createdBy', 'name email role');
  if (!key) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }
  return key;
};

const updateApiKey = async (
  id: string,
  payload: Partial<Pick<IApiKey, 'name' | 'scopes' | 'isActive' | 'expiresAt'>>
): Promise<IApiKey | null> => {
  const key = await ApiKey.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).select('-key');

  if (!key) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }
  return key;
};

const deleteApiKey = async (id: string): Promise<IApiKey | null> => {
  const key = await ApiKey.findByIdAndDelete(id).select('-key');
  if (!key) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
  }
  return key;
};

const regenerateApiKey = async (
  id: string
): Promise<{ apiKey: IApiKey; rawKey: string }> => {
  const existing = await ApiKey.findById(id);
  if (!existing) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'API Key not found');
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
