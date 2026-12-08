import { StatusCodes } from 'http-status-codes';
import ApiError from '../../../errors/ApiError';
import { Devotional, DevotionalRead } from './devotionals.model';
import { VerseRead } from '../bible/verseRead.model';
import { IDevotional } from './devotionals.interface';
import { ChurchInfo } from '../churchInfo/churchInfo.model';

const getEffectiveTodayString = async (): Promise<string> => {
  const churchInfo = await ChurchInfo.findOne();
  const tz = churchInfo?.timezone || 'UTC';
  const appearanceTime = churchInfo?.devotional_appearance_time || '00:00';
  
  const now = new Date();
  
  const parts = new Intl.DateTimeFormat('en-US', { 
    timeZone: tz, 
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now);

  const y = Number(parts.find(p => p.type === 'year')?.value);
  const m = Number(parts.find(p => p.type === 'month')?.value) - 1; // 0-indexed
  const d = Number(parts.find(p => p.type === 'day')?.value);
  const h = Number(parts.find(p => p.type === 'hour')?.value);
  const min = Number(parts.find(p => p.type === 'minute')?.value);

  const [appHStr, appMStr] = appearanceTime.split(':');
  const appH = Number(appHStr) || 0;
  const appM = Number(appMStr) || 0;

  const nowMinutes = h * 60 + min;
  const appMinutes = appH * 60 + appM;

  const effectiveDate = new Date(Date.UTC(y, m, d));
  if (nowMinutes < appMinutes) {
    effectiveDate.setUTCDate(effectiveDate.getUTCDate() - 1);
  }

  return effectiveDate.toISOString().split('T')[0];
};

const calculateDayLabel = (dateStr: string | Date | undefined | null): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  return days[date.getUTCDay()];
};

const mapDevotional = (d: any) => {
  const dateObj = new Date(d.date);
  return {
    id: d._id,
    title: d.title,
    dayLabel: calculateDayLabel(d.assignedDateString),
    date: d.assignedDateString ? new Date(d.assignedDateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unassigned',
    dateISO: d.assignedDateString || '',
    posted: !!d.assignedDateString && d.assignedDateString <= new Date().toISOString().split('T')[0],
    scriptureRef: d.scriptureRef,
    scriptureQuote: d.scriptureQuote,
    reflection: d.reflection,
    reflectionPreview: d.reflection ? d.reflection.substring(0, 100) + '...' : '',
    prayer: d.prayer,
    isDraft: d.isDraft,
    publishedAt: d.publishedAt,
  };
};

const autoScheduleDevotionals = async (churchId?: any) => {
  const todayStr = await getEffectiveTodayString();
  const churchFilter = churchId ? { church: churchId } : {};
  
  const activeDevotionals = await Devotional.find({ isDraft: false, ...churchFilter }).lean();
  if (activeDevotionals.length === 0) return;

  const scheduled = activeDevotionals.filter(d => d.assignedDateString && d.assignedDateString >= todayStr);
  const needsScheduling = activeDevotionals.filter(d => !d.assignedDateString || d.assignedDateString < todayStr);
  
  if (needsScheduling.length === 0) return;

  needsScheduling.sort((a, b) => {
    return a._id.toString().localeCompare(b._id.toString());
  });

  let currentMaxDate = new Date(todayStr);
  currentMaxDate.setDate(currentMaxDate.getDate() - 1); 

  if (scheduled.length > 0) {
    const maxDateStr = scheduled.reduce((max, d) => d.assignedDateString! > max ? d.assignedDateString! : max, "1970-01-01");
    currentMaxDate = new Date(maxDateStr);
  }

  for (const d of needsScheduling) {
    currentMaxDate.setDate(currentMaxDate.getDate() + 1);
    const nextDateStr = currentMaxDate.toISOString().split('T')[0];
    
    const updatePayload: any = {
      assignedDateString: nextDateStr,
      notificationSent: false
    };

    if (d.assignedDateString) {
      updatePayload.lastShownDate = d.assignedDateString;
    }

    await Devotional.findByIdAndUpdate(d._id, updatePayload);
  }
};

const getDevotionals = async (page: number = 1, limit: number = 20, includeDrafts: boolean = false, userId?: string, churchId?: any) => {
  await autoScheduleDevotionals(churchId);
  const skip = (page - 1) * limit;

  let devotionals: any[] = [];
  let total = 0;

  const churchFilter = churchId ? { church: churchId } : {};

  if (includeDrafts) {
    const query = { ...churchFilter };
    const [docs, count] = await Promise.all([
      Devotional.find(query).sort({ _id: -1 }).skip(skip).limit(limit).lean(),
      Devotional.countDocuments(query),
    ]);
    devotionals = docs;
    total = count;
  } else {
    const todayStr = await getEffectiveTodayString();
    const pipeline: any[] = [
      { $match: { isDraft: false, ...churchFilter } },
      {
        $addFields: {
          effectiveDate: {
            $cond: {
              if: { 
                $and: [ 
                  { $ne: ["$assignedDateString", null] }, 
                  { $lte: ["$assignedDateString", todayStr] } 
                ] 
              },
              then: "$assignedDateString",
              else: "$lastShownDate"
            }
          }
        }
      },
      { $match: { effectiveDate: { $ne: null } } }
    ];

    const [docs, countResult] = await Promise.all([
      Devotional.aggregate([
        ...pipeline,
        { $sort: { effectiveDate: -1, _id: -1 } },
        { $skip: skip },
        { $limit: limit }
      ]),
      Devotional.aggregate([
        ...pipeline,
        { $count: "total" }
      ])
    ]);
    
    devotionals = docs;
    total = countResult.length > 0 ? countResult[0].total : 0;
  }

  let readIds: string[] = [];
  if (userId) {
    const reads = await DevotionalRead.find({ userId, devotionalId: { $in: devotionals.map(d => d._id) } }).select('devotionalId').lean();
    readIds = reads.map(r => r.devotionalId.toString());
  }

  return {
    devotionals: devotionals.map(d => {
      const isRead = readIds.includes(d._id.toString());
      if (includeDrafts) {
        return {
          ...mapDevotional(d),
          isRead
        };
      } else {
        const dateStr = d.effectiveDate;
        return {
          id: d._id,
          title: d.title,
          dayLabel: calculateDayLabel(dateStr),
          date: dateStr ? new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unassigned',
          dateISO: dateStr || '',
          scriptureRef: d.scriptureRef,
          reflectionPreview: d.reflection ? d.reflection.substring(0, 100) + '...' : '',
          isRead
        };
      }
    }),
    total,
    page,
    limit,
  };
};

const getTodayDevotional = async (userId?: string, churchId?: any) => {
  await autoScheduleDevotionals(churchId);

  const todayStr = await getEffectiveTodayString();
  const churchFilter = churchId ? { church: churchId } : {};

  let devotional = await Devotional.findOne({
    isDraft: false,
    assignedDateString: todayStr,
    ...churchFilter,
  }).lean();

  if (!devotional) {
    devotional = await Devotional.findOne({ isDraft: false, ...churchFilter }).sort({ assignedDateString: 1 }).lean();
  }

  if (!devotional) throw new ApiError(StatusCodes.NOT_FOUND, "No active devotionals found for this church");
  
  let isRead = false;
  if (userId) {
    const existing = await DevotionalRead.findOne({ devotionalId: devotional._id, userId });
    isRead = !!existing;
  }

  return { ...mapDevotional(devotional), isRead };
};

const getDevotionalById = async (id: string, userId?: string) => {
  const devotional = await Devotional.findById(id).lean();
  if (!devotional) throw new ApiError(StatusCodes.NOT_FOUND, 'Devotional not found');
  
  let isRead = false;
  if (userId) {
    const existing = await DevotionalRead.findOne({ devotionalId: devotional._id, userId });
    isRead = !!existing;
  }
  
  return { ...mapDevotional(devotional), isRead };
};

const markAsRead = async (devotionalId: string, userId: string) => {
  const existing = await DevotionalRead.findOne({ devotionalId, userId });
  if (existing) {
    await DevotionalRead.deleteOne({ _id: existing._id });
    return { isRead: false, readAt: null };
  }

  const read = await DevotionalRead.create({ devotionalId, userId });
  return { isRead: true, readAt: read.readAt };
};

const getReadStatus = async (userId: string) => {
  const reads = await DevotionalRead.find({ userId }).select('devotionalId').lean();
  return { readIds: reads.map(r => r.devotionalId.toString()) };
};

const createDevotional = async (payload: Partial<IDevotional>) => {
  if (!payload.isDraft && !payload.publishedAt) {
    payload.publishedAt = new Date();
  }
  const result = await Devotional.create(payload);
  await autoScheduleDevotionals();



  return mapDevotional(result);
};

const updateDevotional = async (id: string, payload: Partial<IDevotional>) => {
  const existing = await Devotional.findById(id).lean();
  if (!existing) throw new ApiError(StatusCodes.NOT_FOUND, 'Devotional not found');

  if (payload.isDraft === false && !payload.publishedAt) {
    payload.publishedAt = new Date();
  }
  const updated = await Devotional.findByIdAndUpdate(id, payload, { new: true }).lean();
  if (!updated) throw new ApiError(StatusCodes.NOT_FOUND, 'Devotional not found');
  


  await autoScheduleDevotionals();
  return mapDevotional(updated);
};

const deleteDevotional = async (id: string) => {
  const deleted = await Devotional.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(StatusCodes.NOT_FOUND, 'Devotional not found');
  await DevotionalRead.deleteMany({ devotionalId: id });
  return mapDevotional(deleted);
};

const getStats = async (churchId?: any) => {
  const churchFilter = churchId ? { church: churchId } : {};
  const todayStr = await getEffectiveTodayString();

  const churchDevotionals = await Devotional.find(churchFilter).select('_id').lean();
  const devotionalIds = churchDevotionals.map((d) => d._id);
  const readsQuery = churchId ? { devotionalId: { $in: devotionalIds } } : {};

  const [totalDevotionals, totalReads, allReads, upcomingScheduled] = await Promise.all([
    Devotional.countDocuments(churchFilter),
    churchId && devotionalIds.length === 0 ? 0 : DevotionalRead.countDocuments(readsQuery),
    churchId && devotionalIds.length === 0 ? [] : DevotionalRead.find(readsQuery).populate('devotionalId').lean(),
    Devotional.countDocuments({ isDraft: false, assignedDateString: { $gt: todayStr }, ...churchFilter }),
  ]);

  const uniqueReaders = new Set(allReads.map(r => r.userId)).size;

  // Most read calculation
  const readCounts: Record<string, number> = {};
  allReads.forEach(r => {
    const dId = r.devotionalId?._id?.toString();
    if (dId) readCounts[dId] = (readCounts[dId] || 0) + 1;
  });

  let mostReadTitle = "N/A";
  let maxCount = 0;
  Object.keys(readCounts).forEach(dId => {
    if (readCounts[dId] > maxCount) {
      maxCount = readCounts[dId];
      const matchingRead = allReads.find(r => r.devotionalId?._id?.toString() === dId);
      mostReadTitle = (matchingRead?.devotionalId as any)?.title || "Unknown";
    }
  });

  // Calculate avg reads per day
  const activeDaysCount = await Devotional.countDocuments({ isDraft: false, assignedDateString: { $ne: null }, ...churchFilter });
  const avgReadsPerDay = activeDaysCount > 0 ? Math.round(totalReads / activeDaysCount) : 0;

  // Recent 14 days chart data
  const startOfToday = new Date();
  const chartDataPromises = Array.from({ length: 14 }).map(async (_, index) => {
    const i = 13 - index;
    const d = new Date(startOfToday);
    d.setUTCDate(d.getUTCDate() - i);
    const dateIso = d.toISOString().split('T')[0];
    
    // Count reads on that day
    const startOfDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
    
    const count = (churchId && devotionalIds.length === 0)
      ? 0
      : await DevotionalRead.countDocuments({
          readAt: { $gte: startOfDay, $lte: endOfDay },
          ...(churchId ? { devotionalId: { $in: devotionalIds } } : {}),
        });
    
    return { date: dateIso, reads: count };
  });

  const chartData = await Promise.all(chartDataPromises);

  // Top 5 devotionals
  const topIds = Object.keys(readCounts).sort((a, b) => readCounts[b] - readCounts[a]).slice(0, 5);
  const topDevotionals = topIds.map(dId => {
    const matchingRead = allReads.find(r => r.devotionalId?._id?.toString() === dId);
    const d = matchingRead?.devotionalId as any;
    return {
      title: d?.title || 'Unknown',
      date: d?.assignedDateString ? new Date(d.assignedDateString).toISOString().split('T')[0] : 'Unassigned',
      readCount: readCounts[dId]
    };
  });

  return {
    totalDevotionals,
    totalReads,
    uniqueReaders,
    avgReadsPerDay,
    mostReadTitle,
    upcomingScheduled,
    chartData,
    topDevotionals
  };
};

const getProfileDevotionalSummary = async (userId: string) => {
  const reads = await DevotionalRead.find({ userId }).sort({ readAt: -1 }).lean();
  // Opening the verse of the day also counts as a day of reading.
  const verseReads = await VerseRead.find({ userId }).select('date').lean();

  if (!reads.length && !verseReads.length) {
    return {
      total_devotionals_read: 0,
      devotionals_streak_days: 0,
      weekly_progress: 0,
      last_read_date: null,
    };
  }

  const total_devotionals_read = reads.length;
  const last_read_date = reads[0]?.readAt ?? null;

  // Unique days (YYYY-MM-DD) with a devotional read or a verse of the day read
  const readDates = Array.from(new Set([
    ...reads.map(r => new Date(r.readAt!).toISOString().split('T')[0]),
    ...verseReads.map(v => v.date),
  ])).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  let streak = 0;
  const today = new Date();
  
  // Calculate start of the current week (Sunday)
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  let weeklyProgress = 0;
  for (const dateStr of readDates) {
    const d = new Date(dateStr);
    if (d >= startOfWeek) {
      weeklyProgress++;
    } else {
      break; // Since readDates are sorted descending, once we go before start of week we can stop
    }
  }

  const todayStr = today.toISOString().split('T')[0];
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  // If the user read today or yesterday, they have an active streak
  if (readDates[0] === todayStr || readDates[0] === yesterdayStr) {
    let checkDate = new Date(readDates[0]);
    
    for (let i = 0; i < readDates.length; i++) {
      const dStr = checkDate.toISOString().split('T')[0];
      if (readDates[i] === dStr) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  return {
    total_devotionals_read,
    devotionals_streak_days: streak,
    weekly_progress: weeklyProgress,
    last_read_date,
  };
};

export const DevotionalsService = {
  getDevotionals,
  getTodayDevotional,
  getDevotionalById,
  markAsRead,
  getReadStatus,
  createDevotional,
  updateDevotional,
  deleteDevotional,
  getStats,
  getProfileDevotionalSummary,
};
