import { model, Schema, Types } from 'mongoose';

export type ChurchRequestType = 'change' | 'all_access';
export type ChurchRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface IChurchRequest {
  _id?: Types.ObjectId;
  user: Types.ObjectId;
  type: ChurchRequestType;
  fromChurch?: Types.ObjectId | null;
  toChurch?: Types.ObjectId | null;
  reason?: string;
  status: ChurchRequestStatus;
  reviewedBy?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/** A member asking to move church, or to see every church. */
const churchRequestSchema = new Schema<IChurchRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['change', 'all_access'], required: true },
    fromChurch: { type: Schema.Types.ObjectId, ref: 'Church', default: null },
    toChurch: { type: Schema.Types.ObjectId, ref: 'Church', default: null },
    reason: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// One open request of each kind per member.
churchRequestSchema.index(
  { user: 1, type: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export const ChurchRequest = model<IChurchRequest>('ChurchRequest', churchRequestSchema);
