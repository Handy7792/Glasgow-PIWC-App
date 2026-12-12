import bcrypt from 'bcrypt';
import { StatusCodes } from 'http-status-codes';
import { JwtPayload } from 'jsonwebtoken';
import type { StringValue } from 'ms';
import config from '../../../config';
import ApiError from '../../../errors/ApiError';
import { emailHelper } from '../../../helpers/emailHelper';
import { jwtHelper } from '../../../helpers/jwtHelper';
import { emailTemplate } from '../../../shared/emailTemplate';
import { debug } from '../../../shared/debug';
import {
  IAuthResetPassword,
  IChangePassword,
  ILoginData,
  IVerifyEmail,
} from '../../../types/auth';
import cryptoToken from '../../../util/cryptoToken';
import generateOTP from '../../../util/generateOTP';
import { USER_ROLES } from '../../../enums/user';
import { ResetToken } from '../resetToken/resetToken.model';
import { User } from '../user/user.model';
import { NotificationToken } from '../notification/notification.model';
import { mergeGuestIntoUser } from './guestMerge';

//device init - create guest user from deviceId
const deviceInitToDB = async (payload: {
  deviceId: string;
  fcmToken: string;
  platform?: 'android' | 'ios' | 'web';
}) => {
  const { deviceId, fcmToken, platform } = payload;

  if (!deviceId) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Device ID is required');
  }
  if (!fcmToken) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'FCM Token is required');
  }

  // Check if a user already exists with this deviceId
  let user = await User.findOne({ deviceId });

  if (!user) {
    // Create a new guest user
    user = await User.create({
      role: USER_ROLES.GUEST,
      deviceId,
      verified: false,
      status: 'active',
    });
  }

  // Save or update the FCM token ("unknown" = the phone had no token yet)
  const existingToken =
    fcmToken === 'unknown' ? null : await NotificationToken.findOne({ token: fcmToken });
  if (existingToken) {
    existingToken.user = user._id as any;
    if (platform) existingToken.platform = platform;
    await existingToken.save();
  } else if (fcmToken !== 'unknown') {
    await NotificationToken.create({
      token: fcmToken,
      user: user._id,
      platform: platform || 'android',
    });
  }

  // Create tokens
  const jwtPayload = {
    id: user._id,
    role: user.role,
    email: user.email || null,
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

  return { accessToken, refreshToken };
};

//login
const loginUserFromDB = async (
  payload: ILoginData & { deviceId?: string; fcmToken?: string; platform?: 'android' | 'ios' | 'web' }
) => {
  const { email, password, deviceId, fcmToken, platform } = payload;
  debug('auth.login.db', { email });
  const isExistUser = await User.findOne({ email }).select('+password');
  if (!isExistUser) {
    debug('auth.login.db.user_missing', { email });
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  //check verified and status
  if (!isExistUser.verified) {
    debug('auth.login.db.not_verified', { email });
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'Please verify your account, then try to login again'
    );
  }

  //check user status
  if (isExistUser.status === 'delete') {
    debug('auth.login.db.deactivated', { email });
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'You don’t have permission to access this content.It looks like your account has been deactivated.'
    );
  }

  //check match password
  if (
    password &&
    !(await User.isMatchPassword(password, isExistUser.password!))
  ) {
    debug('auth.login.db.password_mismatch', { email });
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Password is incorrect!');
  }

  //create tokens
  const jwtPayload = {
    id: isExistUser._id,
    role: isExistUser.role,
    email: isExistUser.email,
    church: isExistUser.church || null,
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
  debug('auth.login.db.tokens_created', { email });

  // If deviceId is provided, link the device to this user
  if (deviceId) {
    // Find the guest user with this deviceId and clean up
    const guestUser = await User.findOne({ deviceId, role: USER_ROLES.GUEST });
    if (guestUser && String(guestUser._id) !== String(isExistUser._id)) {
      // Keep what they did as a guest (saved sermons, RSVPs, reading
      // progress, prayers, church) on the account, then remove the guest.
      try {
        await mergeGuestIntoUser(guestUser, isExistUser);
      } catch (err) {
        console.error('Failed to move guest data on sign-in:', err);
      }
      await User.findByIdAndDelete(guestUser._id);
    }

    // Link deviceId to the logged-in user
    await User.findByIdAndUpdate(isExistUser._id, { deviceId });

    // Move the guest's FCM tokens to the logged-in user. Only when a guest
    // was found: a filter of { user: undefined } would match other people's
    // tokens and send them this user's notifications.
    if (guestUser) {
      await NotificationToken.updateMany(
        { user: guestUser._id },
        { user: isExistUser._id }
      );
    }
  }

  // Link this phone's FCM token to the user, so personal notifications
  // (event reminders, prayer updates) reach them.
  if (typeof fcmToken === 'string' && fcmToken.length > 20 && fcmToken !== 'unknown') {
    await NotificationToken.findOneAndUpdate(
      { token: fcmToken },
      { $set: { user: isExistUser._id, ...(platform ? { platform } : {}) } },
      { upsert: true, new: true }
    );
  }

  return { accessToken, refreshToken };
};

//forget password
const forgetPasswordToDB = async (email: string) => {
  const isExistUser = await User.isExistUserByEmail(email);
  if (!isExistUser) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  //save to DB first, so the code in the email always works
  const otp = generateOTP();
  const authentication = {
    oneTimeCode: otp,
    expireAt: new Date(Date.now() + OTP_VALID_MINUTES * 60000),
  };
  await User.findOneAndUpdate({ email }, { $set: { authentication } });

  //send mail; say so if it could not be sent instead of leaving them waiting
  const forgetPassword = emailTemplate.resetPassword({ otp, email: isExistUser.email } as any);
  const sent = await emailHelper.sendEmail(forgetPassword);
  if (!sent) {
    throw new ApiError(
      StatusCodes.SERVICE_UNAVAILABLE,
      "We couldn't send the email with your code right now. Please try again later or contact your church office."
    );
  }
  debug('auth.forget_password.email_sent', { email });
  otpFailures.delete(String(email).trim().toLowerCase());
  debug('auth.forget_password.saved', { email });
};

// Wrong-code counter per email. After MAX_OTP_FAILURES wrong guesses the code
// is wiped, so a 4-digit code cannot be brute-forced. A new code resets it.
const MAX_OTP_FAILURES = 5;
// How long an emailed code works; emails can take a few minutes to arrive.
const OTP_VALID_MINUTES = 10;
const otpFailures = new Map<string, number>();

//verify email
const verifyEmailToDB = async (payload: IVerifyEmail) => {
  const { email, oneTimeCode } = payload;
  const isExistUser = await User.findOne({ email }).select('+authentication');
  if (!isExistUser) {
    debug('auth.verify_email.user_missing', { email });
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  if (!oneTimeCode) {
    debug('auth.verify_email.otp_missing', { email });
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'Please give the otp, check your email we send a code'
    );
  }

  const failKey = String(email).trim().toLowerCase();
  if (isExistUser.authentication?.oneTimeCode !== oneTimeCode) {
    debug('auth.verify_email.otp_mismatch', { email });
    const fails = (otpFailures.get(failKey) || 0) + 1;
    if (fails >= MAX_OTP_FAILURES) {
      // Too many wrong guesses: burn this code so it can't be brute-forced.
      otpFailures.delete(failKey);
      await User.findOneAndUpdate(
        { _id: isExistUser._id },
        { $set: { 'authentication.oneTimeCode': null, 'authentication.expireAt': null } }
      );
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        'Too many wrong codes. Please request a new code.'
      );
    }
    otpFailures.set(failKey, fails);
    throw new ApiError(StatusCodes.BAD_REQUEST, 'You provided wrong otp');
  }
  otpFailures.delete(failKey);

  const date = new Date();
  if (date > isExistUser.authentication?.expireAt) {
    debug('auth.verify_email.otp_expired', { email });
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'Otp already expired, Please try again'
    );
  }

  let message;
  let data;

  if (!isExistUser.verified) {
    await User.findOneAndUpdate(
      { _id: isExistUser._id },
      { verified: true, authentication: { oneTimeCode: null, expireAt: null } }
    );
    debug('auth.verify_email.verified', { email });
    message = 'Email verify successfully';
  } else {
    await User.findOneAndUpdate(
      { _id: isExistUser._id },
      {
        authentication: {
          isResetPassword: true,
          oneTimeCode: null,
          expireAt: null,
        },
      }
    );

    //create token ;
    const createToken = cryptoToken();
    await ResetToken.create({
      user: isExistUser._id,
      token: createToken,
      expireAt: new Date(Date.now() + 5 * 60000),
    });
    debug('auth.verify_email.reset_token_created', { email });
    message =
      'Verification Successful: Please securely store and utilize this code for reset password';
    data = createToken;
  }
  return { data, message };
};

//forget password
const resetPasswordToDB = async (
  token: string,
  payload: IAuthResetPassword
) => {
  const { newPassword, confirmPassword } = payload;
  //isExist token
  const isExistToken = await ResetToken.isExistToken(token);
  if (!isExistToken) {
    debug('auth.reset_password.token_missing');
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'You are not authorized');
  }

  //user permission check
  const isExistUser = await User.findById(isExistToken.user).select(
    '+authentication'
  );
  if (!isExistUser?.authentication?.isResetPassword) {
    debug('auth.reset_password.permission_denied');
    throw new ApiError(
      StatusCodes.UNAUTHORIZED,
      "You don't have permission to change the password. Please click again to 'Forgot Password'"
    );
  }

  //validity check
  const isValid = await ResetToken.isExpireToken(token);
  if (!isValid) {
    debug('auth.reset_password.token_expired');
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'Token expired, Please click again to the forget password'
    );
  }

  //check password
  if (newPassword !== confirmPassword) {
    debug('auth.reset_password.password_mismatch');
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "New password and Confirm password doesn't match!"
    );
  }

  const hashPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds)
  );

  const updateData = {
    password: hashPassword,
    authentication: {
      isResetPassword: false,
    },
  };

  await User.findOneAndUpdate({ _id: isExistToken.user }, updateData, {
    new: true,
  });
  debug('auth.reset_password.updated');
};

const changePasswordToDB = async (
  user: JwtPayload,
  payload: IChangePassword
) => {
  const { currentPassword, newPassword, confirmPassword } = payload;
  const isExistUser = await User.findById(user.id).select('+password');
  if (!isExistUser) {
    debug('auth.change_password.user_missing');
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  //current password match
  if (
    currentPassword &&
    !(await User.isMatchPassword(currentPassword, isExistUser.password!))
  ) {
    debug('auth.change_password.password_incorrect');
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Password is incorrect');
  }

  //newPassword and current password
  if (currentPassword === newPassword) {
    debug('auth.change_password.same_password');
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      'Please give different password from current password'
    );
  }
  //new password and confirm password check
  if (newPassword !== confirmPassword) {
    debug('auth.change_password.mismatch');
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Password and Confirm password doesn't matched"
    );
  }

  //hash password
  const hashPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds)
  );

  const updateData = {
    password: hashPassword,
  };
  await User.findOneAndUpdate({ _id: user.id }, updateData, { new: true });
  debug('auth.change_password.updated');
};

const logoutUserFromDB = async () => {
  // Stateless JWT logic implies no action is needed here unless we want to blacklist tokens.
  // We'll just return a success payload.
  return { message: "Logged out successfully" };
};

export const AuthService = {
  deviceInitToDB,
  verifyEmailToDB,
  loginUserFromDB,
  forgetPasswordToDB,
  resetPasswordToDB,
  changePasswordToDB,
  logoutUserFromDB,
  resendVerifyEmailToDB: async (email: string) => {
    const isExistUser = await User.findOne({ email });
    if (!isExistUser) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
    }
    if (isExistUser.verified) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'User already verified');
    }

    const otp = generateOTP();
    const values = {
      name: isExistUser.name,
      otp,
      email: isExistUser.email!,
    };
    const createAccountTemplate = emailTemplate.createAccount(values as any);
    emailHelper.sendEmail(createAccountTemplate);
    debug('auth.resend_verify.sent', { email });

    const authentication = {
      oneTimeCode: otp,
      expireAt: new Date(Date.now() + OTP_VALID_MINUTES * 60000),
    };
    await User.findOneAndUpdate(
      { _id: isExistUser._id },
      { $set: { authentication } }
    );
    otpFailures.delete(String(email).trim().toLowerCase());
  },
  refreshTokenToDB: async (token: string) => {
    if (!token) {
      debug('auth.refresh_token.missing');
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'You are not authorized');
    }
    const decoded = jwtHelper.verifyToken(
      token,
      config.jwt.jwt_refresh_secret as string
    ) as JwtPayload;
    const accessToken = jwtHelper.createToken(
      { id: decoded.id, role: decoded.role, email: decoded.email },
      config.jwt.jwt_secret as string,
      config.jwt.jwt_expire_in as StringValue
    );
    debug('auth.refresh_token.created');
    return accessToken;
  },
};
