import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ApiKeyController } from './apiKey.controller';
import { ApiKeyValidation } from './apiKey.validation';

const router = express.Router();

// Catalog routes (place before /:id routes)
router.get(
  '/catalog',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  ApiKeyController.getApiCatalog
);

router.patch(
  '/catalog/:id',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  validateRequest(ApiKeyValidation.toggleCatalogAccessZodSchema),
  ApiKeyController.toggleCatalogAccess
);

// API Keys CRUD - Only Church Admin can create or regenerate keys
router.post(
  '/',
  auth(USER_ROLES.ADMIN),
  validateRequest(ApiKeyValidation.createApiKeyZodSchema),
  ApiKeyController.createApiKey
);

router.get(
  '/',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  ApiKeyController.getAllApiKeys
);

router.get(
  '/:id',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  ApiKeyController.getApiKeyById
);

router.patch(
  '/:id',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  validateRequest(ApiKeyValidation.updateApiKeyZodSchema),
  ApiKeyController.updateApiKey
);

router.delete(
  '/:id',
  auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN),
  ApiKeyController.deleteApiKey
);

router.post(
  '/:id/regenerate',
  auth(USER_ROLES.ADMIN),
  ApiKeyController.regenerateApiKey
);

export const ApiKeyRoutes = router;
