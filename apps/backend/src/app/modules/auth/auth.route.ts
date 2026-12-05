import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import rateLimit from '../../middlewares/rateLimit';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';

const router = express.Router();

const MIN = 60 * 1000;
// Limits are per IP + email (see rateLimit.ts), so one church Wi-Fi is not one counter.
const loginLimit = rateLimit({ name: 'login', windowMs: 15 * MIN, max: 10 });
const otpSendLimit = rateLimit({ name: 'otp-send', windowMs: 15 * MIN, max: 5 });
const otpVerifyLimit = rateLimit({ name: 'otp-verify', windowMs: 15 * MIN, max: 10 });
const resetLimit = rateLimit({ name: 'reset', windowMs: 15 * MIN, max: 10 });

router.post(
  '/device-init',
  validateRequest(AuthValidation.createDeviceInitZodSchema),
  AuthController.deviceInit
);

router.post(
  '/login',
  loginLimit,
  validateRequest(AuthValidation.createLoginZodSchema),
  AuthController.loginUser
);

router.post(
  '/refresh',
  validateRequest(AuthValidation.createRefreshTokenZodSchema),
  AuthController.refreshToken
);

router.post(
  '/refresh-token',
  validateRequest(AuthValidation.createRefreshTokenZodSchema),
  AuthController.refreshToken
);

router.post(
  '/forget-password',
  otpSendLimit,
  validateRequest(AuthValidation.createForgetPasswordZodSchema),
  AuthController.forgetPassword
);

router.post(
  '/verify-email',
  otpVerifyLimit,
  validateRequest(AuthValidation.createVerifyEmailZodSchema),
  AuthController.verifyEmail
);

router.post(
  '/resend-verify-email',
  otpSendLimit,
  validateRequest(AuthValidation.createResendVerifyEmailZodSchema),
  AuthController.resendVerifyEmail
);

router.post(
  '/reset-password',
  resetLimit,
  validateRequest(AuthValidation.createResetPasswordZodSchema),
  AuthController.resetPassword
);

router.post(
  '/change-password',
  auth(USER_ROLES.ADMIN, USER_ROLES.USER),
  validateRequest(AuthValidation.createChangePasswordZodSchema),
  AuthController.changePassword
);

router.post(
  '/logout',
  auth(USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.GUEST),
  AuthController.logoutUser
);


export const AuthRoutes = router;
