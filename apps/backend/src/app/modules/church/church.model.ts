import { Schema, model } from 'mongoose';
import { ChurchModel, IChurch } from './church.interface';

const churchSchema = new Schema<IChurch, ChurchModel>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    logo_url: {
      type: String,
      default: '',
    },
    cover_image_url: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    country: {
      type: String,
      default: '',
    },
    contact_email: {
      type: String,
      default: '',
    },
    contact_phone: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      default: '',
    },
    mission_statement: {
      type: String,
      default: '',
    },
    vision_statement: {
      type: String,
      default: '',
    },
    sunday_service_time: {
      type: String,
      default: '10:00 AM – 12:30 PM',
    },
    admin_user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

churchSchema.index({ name: 'text', city: 'text', address: 'text' });

export const Church = model<IChurch, ChurchModel>('Church', churchSchema);
