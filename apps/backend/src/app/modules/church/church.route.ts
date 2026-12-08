import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import optionalAuth from '../../middlewares/optionalAuth';
import rateLimit from '../../middlewares/rateLimit';
import validateRequest from '../../middlewares/validateRequest';
import { ChurchController } from './church.controller';
import { ChurchValidation } from './church.validation';

const router = express.Router();

// A few registrations per hour from one address
const registerLimit = rateLimit({ name: 'church-register', windowMs: 60 * 60 * 1000, max: 5, ipOnly: true });

// Public: Get all churches for app selector & landing page
router.get('/', optionalAuth, ChurchController.getAllChurches);

// Public: Self-service church onboarding
router.post(
  '/register',
  registerLimit,
  optionalAuth,
  validateRequest(ChurchValidation.registerChurchZodSchema),
  ChurchController.registerChurch
);

// Public: Get church profile by id or slug
router.get('/:idOrSlug', optionalAuth, ChurchController.getChurchByIdOrSlug);

// Protected: Super Admin creates church manually
router.post(
  '/',
  auth(USER_ROLES.SUPER_ADMIN),
  validateRequest(ChurchValidation.createChurchZodSchema),
  ChurchController.createChurch
);

// Protected: Church Admin (own church) or Super Admin updates church
router.patch(
  '/:id',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN),
  validateRequest(ChurchValidation.updateChurchZodSchema),
  ChurchController.updateChurch
);

// Protected: Super Admin deletes church
router.delete(
  '/:id',
  auth(USER_ROLES.SUPER_ADMIN),
  ChurchController.deleteChurch
);

export const ChurchRoutes = router;
