import { Schema, Types, model } from 'mongoose';

/**
 * A member opened the verse of the day on a given day. Counts towards the
 * weekly progress ring on the app's home screen (with devotional reads).
 */
export interface IVerseRead {
  userId: string;
  church?: Types.ObjectId;
  /** Day read, YYYY-MM-DD in UTC (same as devotional reads in the summary) */
  date: string;
  readAt: Date;
}

const VerseReadSchema = new Schema<IVerseRead>(
  {
    userId: { type: String, required: true },
    church: { type: Schema.Types.ObjectId, ref: 'Church' },
    date: { type: String, required: true },
    readAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One read per member per day
VerseReadSchema.index({ userId: 1, date: 1 }, { unique: true });

export const VerseRead = model<IVerseRead>('VerseRead', VerseReadSchema);
