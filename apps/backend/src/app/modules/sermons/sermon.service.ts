import { StatusCodes } from 'http-status-codes';
import ApiError from '../../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';
import { IPaginationOptions } from '../../../types/pagination';
import { ISermon } from './sermon.interface';
import { Sermon } from './sermon.model';
import { NotificationService } from '../notification/notification.service';

const createSermon = async (payload: ISermon, options: { notify?: boolean } = {}) => {
  const result = await Sermon.create(payload);
  if (options.notify === false) return result;

  // Send push notification automatically
  try {
    await NotificationService.sendNotificationToChurch(result.church ? String(result.church) : null, 'sermon', {
      title: 'New Sermon Available!',
      body: `"${result.title}" has just been added. Tap to watch now!`,
      data: {
        type: 'sermon',
        id: result._id.toString(),
        thumbnail_url: result.thumbnail_url || '',
      },
    });
  } catch (err) {
    // Ignore error if there are no devices or notification fails
    console.error('Failed to send notification for new sermon:', err);
  }

  return result;
};

const getAllSermons = async (
  filters: { search?: string; category_id?: string; churchId?: any },
  paginationOptions: IPaginationOptions
) => {
  const { search, category_id, churchId } = filters;
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(paginationOptions);

  const andConditions = [];

  if (churchId) {
    andConditions.push({ church: churchId });
  }

  if (search) {
    andConditions.push({
      $or: ['title', 'speaker', 'tags'].map(field => ({
        [field]: {
          $regex: search,
          $options: 'i',
        },
      })),
    });
  }

  if (category_id) {
    andConditions.push({ category: category_id });
  }

  const whereConditions =
    andConditions.length > 0 ? { $and: andConditions } : {};

  const result = await Sermon.find(whereConditions)
    .populate('category', 'id name')
    .select('title speaker date duration_seconds thumbnail_url category')
    // Newest sermon first by its own date unless the caller picks a sort.
    .sort(paginationOptions.sortBy ? { [sortBy]: sortOrder } : { date: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Sermon.countDocuments(whereConditions);
  const total_pages = Math.ceil(total / limit);

  return {
    meta: {
      page,
      limit,
      total,
      total_pages,
      has_next_page: page < total_pages,
    },
    data: result,
  };
};

const getSermonById = async (id: string) => {
  const result = await Sermon.findById(id)
    .populate('category', 'id name')
    .select('title speaker video_url thumbnail_url description tags category date duration_seconds');
  if (!result) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Sermon not found!');
  }
  return result;
};

const updateSermon = async (id: string, payload: Partial<ISermon>) => {
  const isExist = await Sermon.findById(id);
  if (!isExist) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Sermon not found!');
  }
  const result = await Sermon.findOneAndUpdate({ _id: id }, payload, {
    new: true,
  });
  return result;
};

const deleteSermon = async (id: string) => {
  const isExist = await Sermon.findById(id);
  if (!isExist) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Sermon not found!');
  }
  const result = await Sermon.findByIdAndDelete(id);
  return result;
};

const getLatestSermons = async (limit: number = 3, churchId?: any) => {
  const query = churchId ? { church: churchId } : {};
  const result = await Sermon.find(query)
    .populate('category', 'id name')
    .select('title speaker date duration_seconds thumbnail_url category')
    .sort({ date: -1, createdAt: -1 })
    .limit(limit);
  
  return result;
};

export const SermonService = {
  createSermon,
  getAllSermons,
  getSermonById,
  updateSermon,
  deleteSermon,
  getLatestSermons,
};
