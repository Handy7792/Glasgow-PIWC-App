import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { MediaService } from './media.service';

const uploadMedia = async (req: Request, res: Response) => {
  try {
    const files = req.files as Partial<Record<string, Express.Multer.File[]>>;
    const file = req.file || (files && (files['image']?.[0] || files['media']?.[0] || files['doc']?.[0] || files['file']?.[0]));
    
    if (!file) {
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: 'No file uploaded' });
    }

    const { type } = req.body;
    const user = (req as any).user;
    
    let mediaType = type;
    if (!mediaType) {
      if (file.mimetype.startsWith('image/')) mediaType = 'image';
      else if (file.mimetype.startsWith('audio/')) {
        return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: 'Audio uploads are no longer supported.' });
      }
      else if (file.mimetype.startsWith('video/')) {
        return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: 'Video uploads are no longer supported. Please use YouTube links.' });
      }
      else mediaType = 'image';
    }

    const churchId = req.churchId || (user?.role !== 'SUPER_ADMIN' ? user?.church : undefined);
    const result = await MediaService.uploadMedia(file, mediaType, user?._id, churchId);

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Media uploaded successfully',
      data: result,
    });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: error.message });
  }
};

const getAllMedia = async (req: Request, res: Response) => {
  try {
    const { type, page, limit, searchTerm } = req.query;
    const user = (req as any).user;
    const churchId = req.churchId || (user?.role !== 'SUPER_ADMIN' ? user?.church : undefined);

    const paginationOptions = {
      page: page ? Number(page) : 1,
      limit: limit !== undefined ? Number(limit) : 18,
      searchTerm: searchTerm ? String(searchTerm) : undefined,
    };

    const result = await MediaService.getAllMedia(type as string, churchId, paginationOptions);

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Media retrieved successfully',
      meta: result.meta,
      data: result.data,
    });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: error.message });
  }
};

const deleteMedia = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await MediaService.deleteMedia(id);

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Media deleted successfully',
      data: null,
    });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: error.message });
  }
};

export const MediaController = {
  uploadMedia,
  getAllMedia,
  deleteMedia,
};
