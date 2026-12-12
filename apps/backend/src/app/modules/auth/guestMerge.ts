import { Model } from 'mongoose';
import { User } from '../user/user.model';
import { EventRSVP } from '../events/events.model';
import { DevotionalRead } from '../devotionals/devotionals.model';
import { VerseRead } from '../bible/verseRead.model';
import { PrayerInteraction, PrayerRequest } from '../prayer/prayer.model';
import { GivingTransaction } from '../giving/giving.model';
import { clearChurchAccess } from '../churchRequest/churchAccess';

/**
 * Moves rows from the guest to the account one by one. Where the account
 * already has the same row (unique index), the guest's copy is dropped.
 */
const moveRows = async (model: Model<any>, field: string, from: any, to: any) => {
  const rows = await model.find({ [field]: from }).select('_id').lean();
  for (const row of rows) {
    try {
      await model.updateOne({ _id: row._id }, { $set: { [field]: to } });
    } catch (err: any) {
      if (err?.code === 11000) await model.deleteOne({ _id: row._id });
      else throw err;
    }
  }
};

/**
 * Called when someone signs in to an existing account on a phone that was
 * used as a guest: the guest's activity moves to the account instead of
 * being lost, and the account takes the phone's church if it has none.
 */
export const mergeGuestIntoUser = async (guest: any, account: any) => {
  const guestId = guest._id;
  const accountId = account._id;

  const update: any = {};
  if (Array.isArray(guest.favoriteSermons) && guest.favoriteSermons.length > 0) {
    update.$addToSet = { favoriteSermons: { $each: guest.favoriteSermons } };
  }
  if (!account.church && guest.church) {
    update.$set = { church: guest.church };
  }
  if (Object.keys(update).length > 0) {
    await User.updateOne({ _id: accountId }, update);
    clearChurchAccess(accountId);
  }

  const tasks: [Model<any>, string, any, any][] = [
    [EventRSVP, 'userId', String(guestId), String(accountId)],
    [DevotionalRead, 'userId', String(guestId), String(accountId)],
    [VerseRead, 'userId', String(guestId), String(accountId)],
    [GivingTransaction, 'userId', String(guestId), String(accountId)],
    [PrayerRequest, 'author_user_id', guestId, accountId],
    [PrayerInteraction, 'user_id', guestId, accountId],
  ];
  for (const [model, field, from, to] of tasks) {
    try {
      await moveRows(model, field, from, to);
    } catch (err) {
      // One kind of data failing must not stop the sign-in.
      console.error(`Guest merge failed for ${model.modelName}:`, err);
    }
  }
};
