import cron from 'node-cron';
import { Church } from '../modules/church/church.model';
import { WatchLiveSettings } from '../modules/watchLive/watchLive.model';
import { Sermon } from '../modules/sermons/sermon.model';
import { SermonService } from '../modules/sermons/sermon.service';

/**
 * Turns each church's new YouTube uploads into sermons, so the app's
 * "Latest sermon" card, the Sermons tab and the "new sermon" notification
 * follow the channel without an admin adding them by hand.
 */

// Shorter videos (clips, the few-second "live stream" stubs) are not sermons.
const MIN_SERMON_SECONDS = 10 * 60;
// Only videos this recent send a "new sermon" notification.
const NOTIFY_WITHIN_MS = 3 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 25;

/** Seconds in an ISO-8601 duration such as "PT1H54M3S". */
export const isoDurationToSeconds = (iso: string): number => {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso || '');
  if (!m) return 0;
  const [, d, h, min, s] = m.map((v) => Number(v) || 0);
  return d * 86400 + h * 3600 + min * 60 + s;
};

/** The YouTube video id in a watch, share, live, shorts or embed link. */
export const youtubeIdFromUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const m =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
  return m ? m[1] : null;
};

/**
 * "This Kind | Pastor Dan Addo | PIWC Stoneyburn" → title "This Kind",
 * speaker "Pastor Dan Addo". Parts naming the church or channel are dropped.
 */
export const splitVideoTitle = (raw: string, channelTitle: string, churchName?: string) => {
  const names = [channelTitle, churchName, 'PIWC Stoneyburn']
    .filter(Boolean)
    .map((n) => String(n).toLowerCase().replace(/\s+/g, ''));
  const isChurchName = (p: string) => {
    const k = p.toLowerCase().replace(/\s+/g, '');
    return names.some((n) => k === n || k.startsWith(n) || n.startsWith(k));
  };
  const parts = raw
    .split('|')
    .map((p) => p.trim())
    .filter((p) => p && !isChurchName(p));

  if (parts.length >= 2) return { title: parts[0], speaker: parts[1] };

  const single = parts[0] || raw.trim();
  // "A Call to Priesthood – Dcn Dr Eric Opoku"
  const dash = single.split(/\s+[–—-]\s+/);
  if (dash.length >= 2) {
    return { title: dash.slice(0, -1).join(' – ').trim(), speaker: dash[dash.length - 1].trim() };
  }
  return { title: single, speaker: channelTitle || 'PIWC' };
};

const getJson = async (url: string) => {
  const res = await fetch(url);
  const data = (await res.json()) as any;
  if (data?.error) throw new Error(data.error.message || 'YouTube API error');
  return data;
};

const findSettings = async (church: any) => {
  const own = await WatchLiveSettings.findOne({ church: church._id }).lean();
  if (own?.youtubeChannelId) return own;
  // The first church's settings were saved before churches existed.
  if (church.isDefault) {
    const legacy = await WatchLiveSettings.findOne({ church: { $exists: false } }).lean();
    if (legacy?.youtubeChannelId) return legacy;
  }
  return own;
};

export type SermonSyncResult = { created: number; updated: number; skipped: number };

/** Imports one church's recent uploads; safe to run any number of times. */
export const syncChurchSermons = async (church: any): Promise<SermonSyncResult> => {
  const result: SermonSyncResult = { created: 0, updated: 0, skipped: 0 };
  const settings: any = await findSettings(church);
  const channelId: string | undefined = settings?.youtubeChannelId;
  const apiKey: string | undefined = settings?.youtubeApiKey || process.env.YOUTUBE_API_KEY;
  if (!channelId || !apiKey || !channelId.startsWith('UC')) return result;

  // Every channel's uploads playlist is its id with "UC" changed to "UU";
  // reading it costs 1 quota unit (a search costs 100).
  const uploads = `UU${channelId.slice(2)}`;
  const list = await getJson(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=${PAGE_SIZE}&playlistId=${uploads}&key=${apiKey}`
  );
  const ids: string[] = (list.items || []).map((i: any) => i.contentDetails?.videoId).filter(Boolean);
  if (ids.length === 0) return result;

  const videos = await getJson(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,liveStreamingDetails&id=${ids.join(',')}&key=${apiKey}`
  );

  const churchFilter = { church: church._id };
  // The first sync fills in past videos without notifying anyone.
  const firstSync = !(await Sermon.exists({ ...churchFilter, source: 'youtube' }));

  // Sermons added by hand that point at one of these videos.
  const manual = await Sermon.find({
    ...churchFilter,
    youtube_video_id: { $exists: false },
    video_url: { $regex: ids.map((id) => id.replace(/[-]/g, '\\-')).join('|') },
  });
  const manualById = new Map<string, any>();
  for (const s of manual) {
    const id = youtubeIdFromUrl(s.video_url);
    if (id) manualById.set(id, s);
  }

  for (const v of videos.items || []) {
    const snippet = v.snippet || {};
    if (snippet.liveBroadcastContent && snippet.liveBroadcastContent !== 'none') {
      result.skipped++; // live now or upcoming; picked up once it has ended
      continue;
    }
    const seconds = isoDurationToSeconds(v.contentDetails?.duration);
    const date = new Date(v.liveStreamingDetails?.actualStartTime || snippet.publishedAt);
    const thumbs = snippet.thumbnails || {};
    const thumbnail = (thumbs.maxres || thumbs.standard || thumbs.high || thumbs.medium || thumbs.default)?.url;

    const known = await Sermon.findOne({ ...churchFilter, youtube_video_id: v.id }).select('_id duration_seconds');
    if (known) {
      if (seconds && known.duration_seconds !== seconds) {
        await Sermon.updateOne({ _id: known._id }, { duration_seconds: seconds });
        result.updated++;
      }
      continue;
    }

    const handMade = manualById.get(v.id);
    if (handMade) {
      // Keep the admin's title and speaker; take the real length from YouTube.
      handMade.youtube_video_id = v.id;
      if (seconds) handMade.duration_seconds = seconds;
      if (!handMade.thumbnail_url && thumbnail) handMade.thumbnail_url = thumbnail;
      await handMade.save();
      result.updated++;
      continue;
    }

    if (seconds < MIN_SERMON_SECONDS) {
      result.skipped++;
      continue;
    }

    const { title, speaker } = splitVideoTitle(snippet.title || '', snippet.channelTitle || '', church.name);
    const notify = !firstSync && Date.now() - date.getTime() < NOTIFY_WITHIN_MS;
    try {
      await SermonService.createSermon(
        {
          church: church._id,
          title,
          speaker,
          date,
          duration_seconds: seconds,
          video_url: `https://www.youtube.com/watch?v=${v.id}`,
          thumbnail_url: thumbnail,
          description: (snippet.description || '').slice(0, 5000),
          youtube_video_id: v.id,
          source: 'youtube',
        } as any,
        { notify }
      );
      result.created++;
    } catch (err: any) {
      // Another run added it at the same moment (unique video id).
      if (err?.code !== 11000) throw err;
    }
  }
  return result;
};

let running = false;

/** Syncs every approved church that has a YouTube channel set. */
export const syncAllChurchSermons = async () => {
  if (running) return;
  running = true;
  try {
    const churches = await Church.find({ isActive: true }).select('_id name isDefault').lean();
    for (const church of churches) {
      try {
        const r = await syncChurchSermons(church);
        if (r.created || r.updated) {
          console.log(`YouTube sermon sync (${church.name}): ${r.created} new, ${r.updated} updated`);
        }
      } catch (err: any) {
        console.error(`YouTube sermon sync failed for ${church.name}:`, err?.message || err);
      }
    }
  } finally {
    running = false;
  }
};

export const startYoutubeSermonSyncCron = () => {
  // Every 30 minutes, and once shortly after start.
  cron.schedule('*/30 * * * *', () => {
    void syncAllChurchSermons();
  });
  setTimeout(() => void syncAllChurchSermons(), 60 * 1000);
};
