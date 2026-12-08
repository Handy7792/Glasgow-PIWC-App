import { Model, Types } from 'mongoose';

export type IPrayerRequest = {
  church?: Types.ObjectId;
  author_name?: string;
  author_user_id?: Types.ObjectId;
  content: string;
  is_anonymous: boolean;
  status: 'active' | 'answered' | 'archived';
  pray_count: number;
  device_fingerprint?: string;
  /** Hidden from the wall, by an admin or after several reports */
  hidden?: boolean;
  report_count?: number;
  reports?: { user_id?: Types.ObjectId | null; device_fingerprint?: string | null; reason?: string; createdAt?: Date }[];
  createdAt?: Date;
  updatedAt?: Date;
};

export type PrayerRequestModel = Model<IPrayerRequest>;

export type IPrayerInteraction = {
  prayer_request_id: Types.ObjectId;
  user_id?: Types.ObjectId;
  device_fingerprint?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type PrayerInteractionModel = Model<IPrayerInteraction>;
