import express, { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import validateRequest from '../../middlewares/validateRequest';
import { UserController } from './user.controller';
import { UserValidation } from './user.validation';
const router = express.Router();

router
  .route('/profile')
  .get(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.getUserProfile)
  .patch(
    auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST),
    fileUploadHandler(),
    (req: Request, res: Response, next: NextFunction) => {
      if (req.body.data) {
        req.body = UserValidation.updateUserZodSchema.parse(
          JSON.parse(req.body.data)
        );
      }
      return UserController.updateProfile(req, res, next);
    }
  )
  .put(
    auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST),
    validateRequest(UserValidation.updateUserZodSchema),
    UserController.updateProfileJson
  );

router
  .route('/')
  .get(auth(USER_ROLES.SUPER_ADMIN), UserController.getAllUsers);

router
  .route('/register')
  .post(
    validateRequest(UserValidation.createUserZodSchema),
    UserController.createUser
  );


router
  .route('/profile/favorite-sermons')
  .get(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.getFavoriteSermons);

router
  .route('/profile/favorite-sermons/:sermonId')
  .post(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.toggleFavoriteSermon);

router
  .route('/giving/summary')
  .get(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.getUserGivingSummary);

router
  .route('/giving/history')
  .get(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.getUserGivingHistory);

router
  .route('/delete-account')
  .delete(auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUEST), UserController.deleteAccount);

router
  .route('/:id')
  .delete(auth(USER_ROLES.SUPER_ADMIN), UserController.deleteUserBySuperAdmin);

export const UserRoutes = router;

