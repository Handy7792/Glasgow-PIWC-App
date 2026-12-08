import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import optionalAuth from '../../middlewares/optionalAuth';
import rateLimit from '../../middlewares/rateLimit';
import validateRequest from '../../middlewares/validateRequest';
import { PrayerController } from './prayer.controller';
import { PrayerValidation } from './prayer.validation';

const router = express.Router();

router.post(
  '/requests',
  optionalAuth,
  validateRequest(PrayerValidation.createPrayerRequestZodSchema),
  PrayerController.createRequest
);

router.get(
  '/requests',
  optionalAuth,
  PrayerController.getRequests
);

router.get(
  '/requests/mine',
  auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.GUEST),
  PrayerController.getMyRequests
);

router.get(
  '/requests/stats',
  auth(USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN, USER_ROLES.SUPER_ADMIN),
  PrayerController.getStats
);

router.get(
  '/requests/:id',
  PrayerController.getSingleRequest
);

router.post(
  '/requests/:id/pray',
  optionalAuth,
  validateRequest(PrayerValidation.prayForRequestZodSchema),
  PrayerController.prayForRequest
);

// A few reports per hour from one address
const reportLimit = rateLimit({ name: 'prayer-report', windowMs: 60 * 60 * 1000, max: 20, ipOnly: true });

router.post(
  '/requests/:id/report',
  reportLimit,
  optionalAuth,
  validateRequest(PrayerValidation.reportPrayerRequestZodSchema),
  PrayerController.reportRequest
);

router.patch(
  '/requests/:id',
  optionalAuth,
  validateRequest(PrayerValidation.updatePrayerRequestZodSchema),
  PrayerController.updateRequest
);

router.delete(
  '/requests/:id',
  optionalAuth,
  validateRequest(PrayerValidation.deletePrayerRequestZodSchema),
  PrayerController.deleteRequest
);

export const PrayerRoutes = router;
