import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { StatusCodes } from 'http-status-codes';
import ApiError from '../../../errors/ApiError';
import {
  INotificationLog,
  INotificationToken,
} from './notification.interface';
import { NotificationLog, NotificationToken } from './notification.model';
import { Church } from '../church/church.model';

// Initialize Firebase Admin
try {
  if (!getApps().length) {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      // Forcibly remove the conflicting environment variable so Firebase doesn't crash looking for the file
      delete process.env.GOOGLE_APPLICATION_CREDENTIALS;

      let serviceAccount;
      try {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      } catch (e) {
        const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_JSON, 'base64').toString('utf8');
        serviceAccount = JSON.parse(decoded);
      }
      initializeApp({
        credential: cert(serviceAccount),
      });
    } else {
      initializeApp();
    }
  }
} catch (error) {
  console.error('Firebase admin initialization error', error);
}

// Firebase error codes meaning the app was uninstalled or the token is bad.
const DEAD_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

/**
 * Sends to device tokens in batches of 500 (Firebase's limit per call),
 * skips placeholder tokens and deletes tokens Firebase reports as dead.
 */
const sendToTokens = async (
  allTokens: string[],
  payload: { title: string; body: string; data?: { [key: string]: string } }
): Promise<{ successCount: number; failureCount: number }> => {
  const tokens = allTokens.filter((t) => typeof t === 'string' && t.length > 20 && t !== 'unknown');
  let successCount = 0;
  let failureCount = 0;
  const dead: string[] = [];

  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);
    const message: any = {
      notification: { title: payload.title, body: payload.body },
      tokens: batch,
    };
    if (payload.data) message.data = payload.data;

    const response = await getMessaging().sendEachForMulticast(message);
    successCount += response.successCount;
    failureCount += response.failureCount;
    response.responses.forEach((resp: any, idx: number) => {
      if (!resp.success && DEAD_TOKEN_CODES.has(resp.error?.code)) dead.push(batch[idx]);
    });
  }

  if (dead.length > 0) {
    await NotificationToken.deleteMany({ token: { $in: dead } });
  }
  return { successCount, failureCount };
};

const saveDeviceToken = async (
  payload: INotificationToken
): Promise<INotificationToken> => {
  const updateData: any = {};
  if (payload.platform) updateData.platform = payload.platform;
  if (payload.user) {
    updateData.user = payload.user;
  }

  // Use findOneAndUpdate with upsert: true to prevent E11000 duplicate key error
  const result = await NotificationToken.findOneAndUpdate(
    { token: payload.token },
    { $set: updateData },
    { upsert: true, new: true }
  );

  return result;
};

const sendNotificationToAll = async (payload: {
  title: string;
  body: string;
  data?: { [key: string]: string };
}): Promise<INotificationLog> => {
  const tokens = await NotificationToken.find().distinct('token');

  if (!tokens || tokens.length === 0) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'No device tokens found');
  }

  let successCount = 0;
  let failureCount = 0;

  try {
    ({ successCount, failureCount } = await sendToTokens(tokens, payload));
  } catch (error: any) {
    console.error('Error sending message:', error);
    throw new ApiError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      `Failed to send notifications: ${error.message || 'Unknown error'}`
    );
  }

const logResult = await NotificationLog.create({
    title: payload.title,
    body: payload.body,
    successCount,
    failureCount,
  });

  return logResult;
};

const sendNotificationToTopic = async (
  topic: string,
  payload: {
    title: string;
    body: string;
    data?: { [key: string]: string };
  }
): Promise<INotificationLog> => {
  const message: any = {
    notification: {
      title: payload.title,
      body: payload.body,
    },
    topic: topic,
  };

  if (payload.data) {
    message.data = payload.data;
  }

  let successCount = 0;
  let failureCount = 0;

  try {
    const response = await getMessaging().send(message);
    successCount = 1; // topic send counts as 1 successful message dispatch
  } catch (error: any) {
    console.error(`Error sending message to topic ${topic}:`, error);
    failureCount = 1;
    throw new ApiError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      `Failed to send topic notification: ${error.message || 'Unknown error'}`
    );
  }

  const logResult = await NotificationLog.create({
    title: payload.title,
    body: payload.body,
    successCount,
    failureCount,
  });

  return logResult;
};

/** Topic for one church's members, e.g. "church_<id>_sermon". */
export const churchTopic = (type: string, churchId: string) => `church_${churchId}_${type}`;

/**
 * Sends a notification to the members of one church (the app joins the
 * topics of the church selected in it), or of every church when churchId is
 * empty. Phones on the old app version only joined the plain topics
 * ("sermon", ...), so the default church's notifications also go there.
 */
const sendNotificationToChurch = async (
  churchId: string | null | undefined,
  type: 'sermon' | 'devotional' | 'service_reminder' | 'event' | 'custom',
  payload: { title: string; body: string; data?: { [key: string]: string } }
): Promise<INotificationLog> => {
  // Churches waiting for approval send nothing
  const churches = await Church.find(churchId ? { _id: churchId, isActive: true } : { isActive: true }).select('_id isDefault');
  const topics = churches.map((c: any) => churchTopic(type, String(c._id)));
  if (!churchId || churches.some((c: any) => c.isDefault)) topics.push(type);

  let successCount = 0;
  let failureCount = 0;
  for (const topic of topics) {
    const message: any = {
      notification: { title: payload.title, body: payload.body },
      topic,
    };
    if (payload.data) message.data = payload.data;
    try {
      await getMessaging().send(message);
      successCount++;
    } catch (error: any) {
      console.error(`Error sending message to topic ${topic}:`, error);
      failureCount++;
    }
  }

  if (topics.length > 0 && successCount === 0) {
    throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to send notification');
  }

  return NotificationLog.create({
    title: payload.title,
    body: payload.body,
    successCount,
    failureCount,
  });
};

const sendNotificationToUser = async (
  userId: string,
  payload: {
    title: string;
    body: string;
    data?: { [key: string]: string };
  }
): Promise<INotificationLog | null> => {
  const tokens = await NotificationToken.find({ user: userId }).distinct('token');

  if (!tokens || tokens.length === 0) {
    // Silently ignore if the user doesn't have any registered devices.
    return null;
  }

  let successCount = 0;
  let failureCount = 0;

  try {
    ({ successCount, failureCount } = await sendToTokens(tokens, payload));
  } catch (error: any) {
    console.error(`Error sending message to user ${userId}:`, error);
    failureCount = tokens.length;
  }

const logResult = await NotificationLog.create({
    title: payload.title,
    body: payload.body,
    successCount,
    failureCount,
  });

  return logResult;
};


const sendNotificationToUsers = async (
  userIds: string[],
  payload: {
    title: string;
    body: string;
    data?: { [key: string]: string };
  }
): Promise<INotificationLog | null> => {
  if (!userIds || userIds.length === 0) return null;

  const tokens = await NotificationToken.find({ user: { $in: userIds } }).distinct('token');

  if (!tokens || tokens.length === 0) {
    return null;
  }

  let successCount = 0;
  let failureCount = 0;

  try {
    ({ successCount, failureCount } = await sendToTokens(tokens, payload));
  } catch (error: any) {
    console.error(`Error sending message to users:`, error);
    failureCount = tokens.length;
  }

const logResult = await NotificationLog.create({
    title: payload.title,
    body: payload.body,
    successCount,
    failureCount,
  });

  return logResult;
};

export const NotificationService = {
  saveDeviceToken,
  sendNotificationToAll,
  sendNotificationToTopic,
  sendNotificationToChurch,
  sendNotificationToUser,
  sendNotificationToUsers,
};
