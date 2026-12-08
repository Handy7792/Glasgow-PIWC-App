import cron from 'node-cron';
import { Devotional } from '../modules/devotionals/devotionals.model';
import { NotificationService } from '../modules/notification/notification.service';
import { ChurchInfo } from '../modules/churchInfo/churchInfo.model';

const sendTodaysDevotional = async (churchInfo: any) => {
  const tz = churchInfo?.timezone || 'UTC';
  const appearanceTime = churchInfo?.devotional_appearance_time || '00:00';

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());

  const y = Number(parts.find(p => p.type === 'year')?.value);
  const m = Number(parts.find(p => p.type === 'month')?.value) - 1;
  const d = Number(parts.find(p => p.type === 'day')?.value);
  const h = Number(parts.find(p => p.type === 'hour')?.value);
  const min = Number(parts.find(p => p.type === 'minute')?.value);

  const [appHStr, appMStr] = appearanceTime.split(':');
  const appMinutes = (Number(appHStr) || 0) * 60 + (Number(appMStr) || 0);

  const effectiveDate = new Date(Date.UTC(y, m, d));
  if (h * 60 + min < appMinutes) {
    effectiveDate.setUTCDate(effectiveDate.getUTCDate() - 1);
  }
  const todayStr = effectiveDate.toISOString().split('T')[0];

  // This church's devotional for today that hasn't notified yet
  const todayDevotional = await Devotional.findOne({
    ...(churchInfo.church ? { church: churchInfo.church } : {}),
    isDraft: false,
    assignedDateString: todayStr,
    notificationSent: false,
  });
  if (!todayDevotional) return;

  // Mark first, so a slow send can't make the next run send it again.
  todayDevotional.notificationSent = true;
  await todayDevotional.save();

  await NotificationService.sendNotificationToChurch(
    churchInfo.church ? String(churchInfo.church) : null,
    'devotional',
    {
      title: 'Daily Devotional',
      body: `Today's devotional "${todayDevotional.title}" is ready. Read it now!`,
      data: {
        type: 'devotional',
        devotionalId: todayDevotional._id.toString(),
      },
    }
  );
};

export const startDevotionalCron = () => {
  // Run every minute to check if today's devotional has sent a notification
  cron.schedule('* * * * *', async () => {
    try {
      // Each church has its own timezone and devotional time.
      const infos = await ChurchInfo.find();
      for (const churchInfo of infos) {
        await sendTodaysDevotional(churchInfo);
      }
    } catch (error) {
      console.error('Error in Devotional Cron Job:', error);
    }
  });
};
