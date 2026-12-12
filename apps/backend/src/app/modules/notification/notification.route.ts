import express from 'express';
import auth from '../../middlewares/auth';
import optionalAuth from '../../middlewares/optionalAuth';
import { USER_ROLES } from '../../../enums/user';
import { NotificationController } from './notification.controller';

const router = express.Router();

router.post('/save-token', optionalAuth, NotificationController.saveDeviceToken);

router.post(
  '/send',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN),
  NotificationController.sendNotification
);

export const NotificationRoutes = router;
