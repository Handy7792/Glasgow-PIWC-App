import { Schema, model } from 'mongoose';
import { IEvent, IEventCategory, IEventRSVP } from './events.interface';

const EventCategorySchema = new Schema<IEventCategory>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const EventCategory = model<IEventCategory>('EventCategory', EventCategorySchema);

const EventSchema = new Schema<IEvent>(
  {
    church: { type: Schema.Types.ObjectId, ref: 'Church', index: true },
    title: { type: String, required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'EventCategory', required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    location: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String },
    // Microsoft Teams (or other) meeting link for online / hybrid events
    onlineLink: { type: String, trim: true },
    // Google Maps link for the event's location
    locationMapLink: { type: String, trim: true },
    isDraft: { type: Boolean, default: false },
    sent_reminders: { type: [String], default: [] },
  },
  { timestamps: true }
);

EventSchema.index({ date: 1 });
EventSchema.index({ isDraft: 1 });
EventSchema.index({ categoryId: 1 });

export const Event = model<IEvent>('Event', EventSchema);

const EventRSVPSchema = new Schema<IEventRSVP>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: String, required: true },
  },
  { timestamps: true }
);

EventRSVPSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export const EventRSVP = model<IEventRSVP>('EventRSVP', EventRSVPSchema);
