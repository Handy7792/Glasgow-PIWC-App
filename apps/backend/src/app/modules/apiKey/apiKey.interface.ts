import { Model, Types } from 'mongoose';

export interface IApiKey {
  _id?: Types.ObjectId;
  church?: Types.ObjectId;
  name: string;
  key: string; // SHA-256 hashed
  prefix: string; // e.g. "pk_live_a1b2..."
  createdBy: Types.ObjectId;
  scopes: string[]; // Allowed categories (e.g. ['sermons', 'events']) or ['*'] for all
  isActive: boolean;
  lastUsedAt?: Date;
  usageCount: number;
  expiresAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ApiKeyModel = Model<IApiKey, Record<string, unknown>>;

export interface IApiAccessConfig {
  _id?: Types.ObjectId;
  category: string;
  name: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  isPublicApi: boolean; // Accessible via API key if active
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ApiAccessConfigModel = Model<IApiAccessConfig, Record<string, unknown>>;
