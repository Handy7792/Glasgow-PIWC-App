import { Church } from '../app/modules/church/church.model';
import { Sermon } from '../app/modules/sermons/sermon.model';
import { SermonCategory } from '../app/modules/sermonCategory/sermonCategory.model';
import { Event, EventCategory } from '../app/modules/events/events.model';
import { Devotional } from '../app/modules/devotionals/devotionals.model';
import { ApiKey } from '../app/modules/apiKey/apiKey.model';
import { PrayerRequest } from '../app/modules/prayer/prayer.model';
import { GivingFund, GivingTransaction, BankDetails } from '../app/modules/giving/giving.model';
import { CommunityGroup } from '../app/modules/community/community.model';
import { WatchLiveSettings, WatchLivePlatform } from '../app/modules/watchLive/watchLive.model';
import { ChurchInfo } from '../app/modules/churchInfo/churchInfo.model';
import { User } from '../app/modules/user/user.model';
import { USER_ROLES } from '../enums/user';

export const seedDefaultChurchAndMigrate = async () => {
  try {
    // 1. Find or create the default church: PIWC Stoneyburn
    let defaultChurch = await Church.findOne({
      $or: [{ isDefault: true }, { slug: 'piwc-stoneyburn' }],
    });

    if (!defaultChurch) {
      defaultChurch = await Church.create({
        name: 'PIWC Stoneyburn',
        slug: 'piwc-stoneyburn',
        city: 'Stoneyburn',
        country: 'United Kingdom',
        address: '71 Stoneyburn Street, EH47 8JT',
        contact_email: 'piwcstoneyburn@gmail.com',
        sunday_service_time: '10:00 AM – 12:30 PM',
        mission_statement: 'To raise a church of disciples through preaching the Gospel of Jesus Christ.',
        isDefault: true,
        isActive: true,
      });
      console.log('✅ Default church initialized: PIWC Stoneyburn');
    } else {
      if (!defaultChurch.isDefault) {
        defaultChurch.isDefault = true;
        await defaultChurch.save();
      }
    }

    const defaultChurchId = defaultChurch._id;

    // 2. Link existing Admins to PIWC Stoneyburn if unassigned
    const adminUsers = await User.find({
      role: { $in: [USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN] },
      $or: [{ church: { $exists: false } }, { church: null }],
    });

    if (adminUsers.length > 0) {
      await User.updateMany(
        {
          role: { $in: [USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN] },
          $or: [{ church: { $exists: false } }, { church: null }],
        },
        { $set: { church: defaultChurchId } }
      );
      console.log(`✅ Bound ${adminUsers.length} admin user(s) to PIWC Stoneyburn`);
    }

    // Ensure PIWC Stoneyburn has its dedicated Church Admin
    const piwcAdmin = await User.findOne({ email: 'piwcstoneyburn@gmail.com' });
    if (piwcAdmin) {
      if (piwcAdmin.role !== USER_ROLES.CHURCH_ADMIN || String(piwcAdmin.church) !== String(defaultChurchId)) {
        piwcAdmin.role = USER_ROLES.CHURCH_ADMIN;
        piwcAdmin.church = defaultChurchId as any;
        await piwcAdmin.save();
      }
      defaultChurch.admin_user = piwcAdmin._id as any;
      await defaultChurch.save();
    } else {
      const superAdmin = await User.findOne({ role: USER_ROLES.SUPER_ADMIN });
      if (superAdmin && !defaultChurch.admin_user) {
        defaultChurch.admin_user = superAdmin._id as any;
        await defaultChurch.save();
      }
    }

    // 3. Migrate all content collections without a church assigned
    const unassignedFilter = { $or: [{ church: { $exists: false } }, { church: null }] };
    const updatePayload = { $set: { church: defaultChurchId } };

    const [
      sermonsUpdated,
      sermonCategoriesUpdated,
      eventsUpdated,
      eventCategoriesUpdated,
      devotionalsUpdated,
      apiKeysUpdated,
      prayersUpdated,
      givingFundsUpdated,
      givingTransactionsUpdated,
      bankDetailsUpdated,
      communityUpdated,
      watchLiveSettingsUpdated,
      watchLivePlatformsUpdated,
      churchInfoUpdated,
    ] = await Promise.all([
      Sermon.updateMany(unassignedFilter, updatePayload),
      SermonCategory.updateMany(unassignedFilter, updatePayload),
      Event.updateMany(unassignedFilter, updatePayload),
      EventCategory.updateMany(unassignedFilter, updatePayload),
      Devotional.updateMany(unassignedFilter, updatePayload),
      ApiKey.updateMany(unassignedFilter, updatePayload),
      PrayerRequest.updateMany(unassignedFilter, updatePayload),
      GivingFund.updateMany(unassignedFilter, updatePayload),
      GivingTransaction.updateMany(unassignedFilter, updatePayload),
      BankDetails.updateMany(unassignedFilter, updatePayload),
      CommunityGroup.updateMany(unassignedFilter, updatePayload),
      WatchLiveSettings.updateMany(unassignedFilter, updatePayload),
      WatchLivePlatform.updateMany(unassignedFilter, updatePayload),
      ChurchInfo.updateMany(unassignedFilter, updatePayload),
    ]);

    const totalUpdated =
      sermonsUpdated.modifiedCount +
      sermonCategoriesUpdated.modifiedCount +
      eventsUpdated.modifiedCount +
      eventCategoriesUpdated.modifiedCount +
      devotionalsUpdated.modifiedCount +
      apiKeysUpdated.modifiedCount +
      prayersUpdated.modifiedCount +
      givingFundsUpdated.modifiedCount +
      givingTransactionsUpdated.modifiedCount +
      bankDetailsUpdated.modifiedCount +
      communityUpdated.modifiedCount +
      watchLiveSettingsUpdated.modifiedCount +
      watchLivePlatformsUpdated.modifiedCount +
      churchInfoUpdated.modifiedCount;

    if (totalUpdated > 0) {
      console.log(
        `✅ Migration complete: Backfilled ${totalUpdated} legacy record(s) to PIWC Stoneyburn ` +
          `(Sermons: ${sermonsUpdated.modifiedCount}, Events: ${eventsUpdated.modifiedCount}, Devotionals: ${devotionalsUpdated.modifiedCount}, API Keys: ${apiKeysUpdated.modifiedCount})`
      );
    } else {
      console.log('✅ Multi-tenancy check: All records are attributed to their respective churches.');
    }
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
};
