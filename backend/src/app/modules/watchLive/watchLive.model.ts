import { Schema, model } from 'mongoose';
import { IWatchLiveSettingsDoc, IWatchLivePlatformDoc } from './watchLive.interface';

const WatchLiveSettingsSchema = new Schema<IWatchLiveSettingsDoc>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    youtubeApiKey: { type: String, default: '' },
    youtubeChannelId: { type: String, default: '' },
    serviceSchedule: { type: String, default: 'Every Sunday' },
    serviceTime: { type: String, default: '10:00 AM – 12:30 PM' },
    serviceAddress: { type: String, default: '71 Stoneyburn Street, EH47 8JT' },
  },
  {
    timestamps: true,
  }
);

// We want to ensure settings document exists per church (or fallback)
WatchLiveSettingsSchema.statics.getSettings = async function (churchId?: any) {
  const query = churchId ? { church: churchId } : {};
  let settings = await this.findOne(query);
  if (!settings) {
    settings = await this.create(churchId ? { church: churchId } : {});
  }
  return settings;
};

const WatchLivePlatformSchema = new Schema<IWatchLivePlatformDoc>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    label: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    color: { type: String, required: true },
    isYoutube: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    watchUrl: { type: String, default: null },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const WatchLiveSettings = model<IWatchLiveSettingsDoc, any>('WatchLiveSettings', WatchLiveSettingsSchema);
export const WatchLivePlatform = model<IWatchLivePlatformDoc>('WatchLivePlatform', WatchLivePlatformSchema);
