import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import ApiError from '../../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';
import { jwtHelper } from '../../../helpers/jwtHelper';
import config from '../../../config';
import { USER_ROLES } from '../../../enums/user';
import { IPaginationOptions } from '../../../types/pagination';
import { User } from '../user/user.model';
import { IChurch } from './church.interface';
import { Church } from './church.model';
import type { StringValue } from 'ms';

const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

const getUniqueSlug = async (baseSlug: string): Promise<string> => {
  let slug = baseSlug;
  let counter = 1;
  while (await Church.findOne({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  return slug;
};

const createChurch = async (payload: Partial<IChurch>, adminUserId?: string) => {
  const baseSlug = payload.slug ? slugify(payload.slug) : slugify(payload.name || 'church');
  const slug = await getUniqueSlug(baseSlug);

  const churchData: Partial<IChurch> = {
    ...payload,
    slug,
  };

  if (adminUserId && Types.ObjectId.isValid(adminUserId)) {
    churchData.admin_user = new Types.ObjectId(adminUserId);
  }

  const result = await Church.create(churchData);
  return result;
};

const registerChurch = async (payload: {
  churchName: string;
  city?: string;
  country?: string;
  address?: string;
  logo_url?: string;
  adminName: string;
  email: string;
  password: string;
  phone?: string;
}, approved = false) => {
  const { churchName, city, country, address, logo_url, adminName, email, password, phone } = payload;

  const isExistUser = await User.findOne({ email });
  if (isExistUser) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'A user with this email already exists');
  }

  // Generate unique slug
  const baseSlug = slugify(churchName);
  const slug = await getUniqueSlug(baseSlug);

  // 1. Create church document first
  const newChurch = await Church.create({
    name: churchName,
    slug,
    city: city || '',
    country: country || '',
    address: address || '',
    logo_url: logo_url || '',
    contact_email: email,
    contact_phone: phone || '',
    // Self-registered churches wait for the super admin before they show in the app
    isActive: approved,
  });

  // 2. Create the CHURCH_ADMIN user bound to this church
  const newUser = await User.create({
    name: adminName,
    email,
    password,
    role: USER_ROLES.CHURCH_ADMIN,
    church: newChurch._id,
    verified: true,
    status: 'active',
  });

  // 3. Link admin user to church
  newChurch.admin_user = newUser._id as Types.ObjectId;
  await newChurch.save();

  // 4. Generate login tokens for immediate dashboard access
  const jwtPayload = {
    id: newUser._id,
    role: newUser.role,
    email: newUser.email,
    church: newChurch._id,
  };

  const accessToken = jwtHelper.createToken(
    jwtPayload,
    config.jwt.jwt_secret as string,
    config.jwt.jwt_expire_in as StringValue
  );
  const refreshToken = jwtHelper.createToken(
    jwtPayload,
    config.jwt.jwt_refresh_secret as string,
    config.jwt.jwt_refresh_expire_in as StringValue
  );

  return {
    church: newChurch,
    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      church: newChurch._id,
    },
    accessToken,
    refreshToken,
  };
};

const getAllChurches = async (
  filters: { searchTerm?: string; isActive?: boolean | string },
  paginationOptions: IPaginationOptions,
  isSuperAdmin = false
) => {
  const { searchTerm, isActive } = filters;
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(paginationOptions);

  const andConditions: any[] = [];

  if (searchTerm) {
    andConditions.push({
      $or: [
        { name: { $regex: searchTerm, $options: 'i' } },
        { city: { $regex: searchTerm, $options: 'i' } },
        { country: { $regex: searchTerm, $options: 'i' } },
        { address: { $regex: searchTerm, $options: 'i' } },
      ],
    });
  }

  if (!isSuperAdmin) {
    // The public (app, website) only sees approved churches
    andConditions.push({ isActive: true });
  } else if (isActive !== undefined && isActive !== '') {
    andConditions.push({ isActive: isActive === true || isActive === 'true' });
  }

  const whereConditions = andConditions.length > 0 ? { $and: andConditions } : {};

  // Sort default church first, then by specified sort or name
  const sortConditions: { [key: string]: any } = { isDefault: -1 };
  if (sortBy) {
    sortConditions[sortBy] = sortOrder === 'desc' ? -1 : 1;
  } else {
    sortConditions['name'] = 1;
  }

  const query = Church.find(whereConditions);
  // Admin names and emails are for the super admin only
  if (isSuperAdmin) query.populate('admin_user', 'name email role');
  else query.select('-admin_user');
  const result = await query
    .sort(sortConditions)
    .skip(skip)
    .limit(limit);

  const total = await Church.countDocuments(whereConditions);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: result,
  };
};

const getChurchByIdOrSlug = async (idOrSlug: string, isSuperAdmin = false) => {
  const find = (filter: any) => {
    const q = Church.findOne(filter);
    return isSuperAdmin ? q.populate('admin_user', 'name email role') : q.select('-admin_user');
  };
  let church = null;
  if (Types.ObjectId.isValid(idOrSlug)) {
    church = await find({ _id: idOrSlug });
  }
  if (!church) {
    church = await find({ slug: idOrSlug.toLowerCase() });
  }

  if (!church) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Church not found');
  }

  return church;
};

const updateChurch = async (id: string, payload: Partial<IChurch>, user: any) => {
  const church = await Church.findById(id);
  if (!church) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Church not found');
  }

  // Role check: Only SUPER_ADMIN or the assigned CHURCH_ADMIN can update
  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    if (String(church.admin_user) !== String(user.id) && String(church._id) !== String(user.church)) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to update this church');
    }
  }

  // A church admin may edit the church's profile, not its approval,
  // default flag or admin account.
  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    const allowed = [
      'name', 'slug', 'logo_url', 'cover_image_url', 'address', 'city', 'country',
      'contact_email', 'contact_phone', 'website', 'mission_statement',
      'vision_statement', 'sunday_service_time',
    ];
    payload = Object.fromEntries(
      Object.entries(payload).filter(([k]) => allowed.includes(k))
    ) as Partial<IChurch>;
  } else {
    delete (payload as any).isDefault;
    delete (payload as any).admin_user;
  }

  if (payload.slug && payload.slug !== church.slug) {
    const slug = await getUniqueSlug(slugify(payload.slug));
    payload.slug = slug;
  }

  const result = await Church.findByIdAndUpdate(id, payload, { new: true });
  return result;
};

const deleteChurch = async (id: string) => {
  const church = await Church.findById(id);
  if (!church) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Church not found');
  }

  if (church.isDefault) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Cannot delete the platform default church');
  }

  const result = await Church.findByIdAndDelete(id);
  return result;
};

export const ChurchService = {
  createChurch,
  registerChurch,
  getAllChurches,
  getChurchByIdOrSlug,
  updateChurch,
  deleteChurch,
};
