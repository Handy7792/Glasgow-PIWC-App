import { Model, Types } from 'mongoose';

export type ISermonCategory = {
  church?: Types.ObjectId;
  name: string;
};

export type SermonCategoryModel = Model<ISermonCategory>;
