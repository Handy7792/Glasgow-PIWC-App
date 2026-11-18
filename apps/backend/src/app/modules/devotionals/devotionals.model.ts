import { Schema, model } from 'mongoose';
import { IDevotional, IDevotionalRead } from './devotionals.interface';

const DevotionalSchema = new Schema<IDevotional>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    title: { type: String, required: true },
    assignedDateString: { type: String, default: null },
    scriptureRef: { type: String, required: true },
    scriptureQuote: { type: String, required: true },
    reflection: { type: String, required: true },
    prayer: { type: String, required: true },
    isDraft: { type: Boolean, required: true, default: false },
    publishedAt: { type: Date },
    lastShownDate: { type: String, default: null },
    notificationSent: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

DevotionalSchema.index({ isDraft: 1 });
DevotionalSchema.index({ assignedDateString: 1 });

const DevotionalReadSchema = new Schema<IDevotionalRead>(
  {
    devotionalId: { type: Schema.Types.ObjectId, ref: 'Devotional', required: true },
    userId: { type: String, required: true },
    readAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Ensure unique read per user per devotional
DevotionalReadSchema.index({ devotionalId: 1, userId: 1 }, { unique: true });
DevotionalReadSchema.index({ readAt: 1 });

export const Devotional = model<IDevotional>('Devotional', DevotionalSchema);
export const DevotionalRead = model<IDevotionalRead>('DevotionalRead', DevotionalReadSchema);
