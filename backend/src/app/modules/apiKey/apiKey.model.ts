import { Schema, model } from 'mongoose';
import { ApiAccessConfigModel, ApiKeyModel, IApiAccessConfig, IApiKey } from './apiKey.interface';

const apiKeySchema = new Schema<IApiKey, ApiKeyModel>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    prefix: {
      type: String,
      required: true,
    },
    church: {
      type: Schema.Types.ObjectId,
      ref: 'Church',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scopes: {
      type: [String],
      default: ['*'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastUsedAt: {
      type: Date,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const ApiKey = model<IApiKey, ApiKeyModel>('ApiKey', apiKeySchema);

const apiAccessConfigSchema = new Schema<IApiAccessConfig, ApiAccessConfigModel>(
  {
    category: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      required: true,
    },
    isPublicApi: {
      type: Boolean,
      default: true,
    },
    description: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure uniqueness per endpoint + method
apiAccessConfigSchema.index({ endpoint: 1, method: 1 }, { unique: true });

export const ApiAccessConfig = model<IApiAccessConfig, ApiAccessConfigModel>(
  'ApiAccessConfig',
  apiAccessConfigSchema
);
