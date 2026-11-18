// Core multi-tenant platform interfaces

export type UserRole = 'SUPER_ADMIN' | 'CHURCH_ADMIN' | 'MEMBER' | 'GUEST';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  churchId?: string | IChurch;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  avatarUrl?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IChurch {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  adminUserId?: string | IUser;
  createdAt: string;
  updatedAt: string;
}

export interface ISermon {
  _id: string;
  churchId: string;
  title: string;
  speaker: string;
  date: string;
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl?: string;
  description?: string;
  tags?: string[];
  series?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IEvent {
  _id: string;
  churchId: string;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  imageUrl?: string;
  isRecurring?: boolean;
  recurrenceRule?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IGivingFund {
  _id: string;
  churchId: string;
  name: string;
  description?: string;
  targetAmount?: number;
  currentAmount?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IMedia {
  _id: string;
  churchId?: string;
  title: string;
  type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
  url: string;
  size?: number;
  mimeType?: string;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPage?: number;
  };
}
