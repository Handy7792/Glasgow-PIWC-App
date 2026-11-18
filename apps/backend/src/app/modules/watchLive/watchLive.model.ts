import { Schema, model } from 'mongoose';
import { IWatchLiveSettingsDoc, IWatchLivePlatformDoc } from './watchLive.interface';

const WatchLiveSettingsSchema = new Schema<IWatchLiveSettingsDoc>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    youtubeApiKey: { type: String, default: '' },
    youtubeChannelId: { type: String, default: '' },
    serviceSchedule: { type: String, default: 'Every Sunday' },
    serviceTime: { type: String, default: '10:00 AM – 12:30 PM' },
    serviceAddress: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

// We want to ensure settings document exists per church (or fallback)
WatchLiveSettingsSchema.statics.getSettings = async function (churchId?: any) {
  let query: any = {};
  if (churchId) {
    query = { church: churchId };
  } else {
    const firstWithoutChurch = await this.findOne({ church: { $exists: false } });
    if (firstWithoutChurch) return firstWithoutChurch;
    query = {};
  }
  let settings = await this.findOne(query);
  if (!settings) {
    let serviceAddress = '';
    let serviceTime = '10:00 AM – 12:30 PM';
    if (churchId) {
      try {
        const church = await (this.db.model('Church') as any).findById(churchId).select('address city sunday_service_time isDefault');
        if (church) {
          if (church.address) {
            serviceAddress = church.city ? `${church.address}, ${church.city}` : church.address;
          }
          if (church.sunday_service_time) {
            serviceTime = church.sunday_service_time;
          }
        }
      } catch (_) {}
    } else {
      serviceAddress = '71 Stoneyburn Street, EH47 8JT';
    }
    settings = await this.create({
      ...(churchId ? { church: churchId } : {}),
      serviceAddress,
      serviceTime,
    });
  } else if (churchId && (!settings.serviceAddress || settings.serviceAddress === '71 Stoneyburn Street, EH47 8JT')) {
    try {
      const church = await (this.db.model('Church') as any).findById(churchId).select('address city isDefault');
      if (church && !church.isDefault && church.address) {
        settings.serviceAddress = church.city ? `${church.address}, ${church.city}` : church.address;
        await settings.save();
      }
    } catch (_) {}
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
