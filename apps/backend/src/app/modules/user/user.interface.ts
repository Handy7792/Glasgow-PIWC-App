import { Model, Types } from 'mongoose';
import { USER_ROLES } from '../../../enums/user';

export type IUser = {
  name?: string;
  role: USER_ROLES;
  church?: Types.ObjectId;
  allChurchesAccess?: boolean;
  email?: string;
  password?: string;
  image?: string;
  status: 'active' | 'delete';
  verified: boolean;
  deviceId?: string;
  favoriteSermons?: Types.ObjectId[];
  notificationPreferences?: {
    sermon: boolean;
    event: boolean;
    prayer: boolean;
    service_reminder: boolean;
    custom: boolean;
    devotional: boolean;
  };
  authentication?: {
    isResetPassword: boolean;
    oneTimeCode: number;
    expireAt: Date;
  };
};

export type UserModal = {
  isExistUserById(id: string): Promise<IUser | null>;
  isExistUserByEmail(email: string): Promise<IUser | null>;
  isMatchPassword(password: string, hashPassword: string): Promise<boolean>;
} & Model<IUser>;
