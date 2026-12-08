import express from 'express';
import { MediaController } from './media.controller';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import auth from '../../middlewares/auth';
import { USER_ROLES } from '../../../enums/user';
import { StatusCodes } from 'http-status-codes';
import ApiError from '../../../errors/ApiError';
import rateLimit from '../../middlewares/rateLimit';

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.memoryStorage();

// Images only (they go to ImgBB, which takes nothing else), with a size cap
// so one upload cannot fill the server's memory.
const imageUpload = (maxMb: number) =>
  multer({
    storage,
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (/^image\/(png|jpe?g|webp|gif|bmp|tiff|heic|heif|avif)$/.test(file.mimetype)) return cb(null, true);
      cb(new ApiError(StatusCodes.BAD_REQUEST, 'Only image files can be uploaded'));
    },
  });
const publicUpload = imageUpload(5);
const upload = imageUpload(20);

// The church registration form uploads its logo before an account exists
const publicUploadLimit = rateLimit({ name: 'upload-public', windowMs: 60 * 60 * 1000, max: 10, ipOnly: true });

router.post(
  '/upload-public',
  publicUploadLimit,
  publicUpload.single('file'),
  MediaController.uploadMedia
);

router.post('/upload', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN), upload.single('file'), MediaController.uploadMedia);
router.get('/', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN), MediaController.getAllMedia);
router.delete('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN), MediaController.deleteMedia);

export const MediaRoutes = router;
