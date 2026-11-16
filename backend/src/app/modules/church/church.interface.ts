import { Model, Types } from 'mongoose';

export interface IChurch {
  _id?: Types.ObjectId;
  name: string;
  slug: string;
  logo_url?: string;
  cover_image_url?: string;
  address?: string;
  city?: string;
  country?: string;
  contact_email?: string;
  contact_phone?: string;
  website?: string;
  mission_statement?: string;
  vision_statement?: string;
  sunday_service_time?: string;
  admin_user?: Types.ObjectId;
  isActive: boolean;
  isDefault?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ChurchModel = Model<IChurch, Record<string, unknown>>;
