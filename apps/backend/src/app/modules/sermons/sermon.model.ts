import { model, Schema } from 'mongoose';
import { ISermon, SermonModel } from './sermon.interface';

const sermonSchema = new Schema<ISermon, SermonModel>(
  {
    church: {
      type: Schema.Types.ObjectId,
      ref: 'Church',
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    speaker: {
      type: String,
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'SermonCategory',
    },
    date: {
      type: Date,
      required: true,
    },
    duration_seconds: {
      type: Number,
    },
    video_url: { type: String },
    thumbnail_url: {
      type: String,
    },
    key_scripture: {
      type: String,
    },
    description: {
      type: String,
    },
    tags: {
      type: [String],
      default: [],
    },
    // Set on sermons that come from (or were matched to) the church's YouTube channel
    youtube_video_id: {
      type: String,
    },
    source: {
      type: String,
      enum: ['manual', 'youtube'],
      default: 'manual',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
    },
    toObject: {
      virtuals: true,
    },
  }
);


sermonSchema.index({ title: 'text', speaker: 'text', tags: 'text' });
sermonSchema.index({ category: 1 });
sermonSchema.index({ date: -1 });
sermonSchema.index(
  { church: 1, youtube_video_id: 1 },
  { unique: true, partialFilterExpression: { youtube_video_id: { $type: 'string' } } }
);

sermonSchema.virtual('share_url').get(function () {
  const baseUrl = process.env.CORS_ORIGIN?.split(',')[0].trim() || 'https://church-app.com';
  // Fallback to avoid 'localhost' in production if misconfigured, though CORS_ORIGIN is best guess
  return `${baseUrl}/share/sermons/${this._id}`;
});

export const Sermon = model<ISermon, SermonModel>('Sermon', sermonSchema);
