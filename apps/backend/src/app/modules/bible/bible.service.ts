import NodeCache from 'node-cache';
import { BibleSettings } from './bibleSettings.model';
import { IBibleVersion } from './bibleSettings.interface';
import ApiError from '../../../errors/ApiError';
import { StatusCodes } from 'http-status-codes';
import * as cheerio from 'cheerio';
import config from '../../../config';
import { ChurchInfo } from '../churchInfo/churchInfo.model';
import { DevotionalsService } from '../devotionals/devotionals.service';
import { VerseRead } from './verseRead.model';

const cache = new NodeCache();

const YOUVERSION_BASE_URL = 'https://api.youversion.com/v1';

// ─────────────────────────────────────────────────────────────
// Core YouVersion HTTP helper
// ─────────────────────────────────────────────────────────────
const fetchYouVersion = async (endpoint: string): Promise<any> => {
  const YOUVERSION_API_KEY = config.youversion_api_key;
  if (!YOUVERSION_API_KEY) {
    throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'YouVersion API key is not configured');
  }

  const url = `${YOUVERSION_BASE_URL}${endpoint}`;
  console.log(`[Bible] Fetching: ${url}`);
  const response = await fetch(url, {
    headers: {
      'X-YVP-App-Key': YOUVERSION_API_KEY,
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[Bible] API Error: ${response.status} for ${url} — ${errorBody}`);

    let errorMessage = 'YouVersion API Error';
    try {
      const parsed = JSON.parse(errorBody);
      if (parsed.message) {
        errorMessage = parsed.message;
      }
    } catch (e) {
      errorMessage = errorBody || `HTTP ${response.status}`;
    }

    if (errorMessage.includes('Access denied for')) {
      const match = errorMessage.match(/Access denied for (\d+)/);
      if (match) {
        const id = parseInt(match[1], 10);
        try {
          const settings = await BibleSettings.findOne();
          const version = settings?.versions.find((v: any) => v.id === id);
          if (version) {
            errorMessage = `Access denied for ${version.name} (${version.abbreviation})`;
          }
        } catch (dbError) {
          // Fallback if DB fetch fails
        }
      }
    }

    const statusCode = (response.status === 403 || response.status === 401) ? 403 : 502;
    throw new ApiError(statusCode, errorMessage);
  }

  return response.json();
};

// ─────────────────────────────────────────────────────────────
// Fetch live English Bible versions from YouVersion API
// Returns all versions accessible to this API key
// ─────────────────────────────────────────────────────────────
const fetchLiveVersionsFromYouVersion = async (): Promise<IBibleVersion[]> => {
  const CACHE_KEY = 'yv_versions_live';
  const cached = cache.get<IBibleVersion[]>(CACHE_KEY);
  if (cached) return cached;

  const response = await fetchYouVersion('/bibles?language_ranges[]=eng');
  const rawItems: any[] = response.data || [];

  const versions: IBibleVersion[] = rawItems.map((item: any) => ({
    id: Number(item.id),
    name: item.title || item.localized_title || String(item.id),
    abbreviation: item.localized_abbreviation || item.abbreviation || String(item.id),
    isActive: true,
    booksCount: Array.isArray(item.books) ? item.books.length : null,
    deepLink: item.youversion_deep_link || `https://www.bible.com/versions/${item.id}`,
  }));

  // Cache for 24 hours — YouVersion rarely changes their version list
  cache.set(CACHE_KEY, versions, 86400);
  console.log(`[Bible] Fetched ${versions.length} live English versions from YouVersion API`);
  return versions;
};

// ─────────────────────────────────────────────────────────────
// Sync: fetch live versions and upsert into DB
// - New versions are added with isActive: true
// - Existing versions keep their admin-configured isActive value
// - Stale versions (not in live API list) are REMOVED from DB
// ─────────────────────────────────────────────────────────────
const syncVersions = async (): Promise<{ added: number; updated: number; removed: number; total: number }> => {
  // Invalidate cache so we get a fresh list
  cache.del('yv_versions_live');
  const liveVersions = await fetchLiveVersionsFromYouVersion();
  const liveIds = new Set(liveVersions.map(v => v.id));

  let settings = await BibleSettings.findOne();

  if (!settings) {
    // First boot — create from live list only
    settings = await BibleSettings.create({
      defaultVersionId: 111, // NIV11
      versions: liveVersions,
    });
    console.log(`[Bible] DB seeded with ${liveVersions.length} live versions`);
    return { added: liveVersions.length, updated: 0, removed: 0, total: liveVersions.length };
  }

  const existingMap = new Map(settings.versions.map((v: any) => [Number(v.id), v]));
  let added = 0;
  let updated = 0;
  let removed = 0;

  // Remove versions no longer available from YouVersion API
  const staleIds = [...existingMap.keys()].filter(id => !liveIds.has(id));
  if (staleIds.length > 0) {
    const staleNames = staleIds.map(id => {
      const v = existingMap.get(id) as any;
      return `${v?.abbreviation || id}(${id})`;
    }).join(', ');
    console.log(`[Bible] Removing ${staleIds.length} stale versions not in live API: ${staleNames}`);
    (settings as any).versions = settings.versions.filter((v: any) => liveIds.has(Number(v.id)));
    removed = staleIds.length;
  }

  // Add new or update existing
  const updatedExistingMap = new Map(settings.versions.map((v: any) => [Number(v.id), v]));

  for (const liveV of liveVersions) {
    const existing = updatedExistingMap.get(liveV.id);
    if (!existing) {
      // Brand new version from YouVersion — add as active
      (settings.versions as any).push({
        id: liveV.id,
        name: liveV.name,
        abbreviation: liveV.abbreviation,
        isActive: true,
        booksCount: liveV.booksCount,
        deepLink: liveV.deepLink,
      });
      added++;
    } else {
      // Existing — refresh metadata from live API, preserve admin's isActive choice
      (existing as any).name = liveV.name;
      (existing as any).abbreviation = liveV.abbreviation;
      (existing as any).booksCount = liveV.booksCount;
      (existing as any).deepLink = liveV.deepLink;
      updated++;
    }
  }

  await settings.save();
  console.log(`[Bible] Sync complete — added: ${added}, updated: ${updated}, removed: ${removed}`);
  return { added, updated, removed, total: settings.versions.length };
};

// ─────────────────────────────────────────────────────────────
// Ensure DB is seeded; returns settings document
// ─────────────────────────────────────────────────────────────
const ensureSettings = async () => {
  let settings = await BibleSettings.findOne();
  if (!settings || settings.versions.length === 0) {
    console.log('[Bible] No versions in DB — auto-seeding from YouVersion API...');
    await syncVersions();
    settings = await BibleSettings.findOne();
  }
  return settings!;
};

// ─────────────────────────────────────────────────────────────
// Book abbreviation map for display
// ─────────────────────────────────────────────────────────────
const STANDARD_ABBREVIATIONS: Record<string, string> = {
  GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deut', JOS: 'Josh', JDG: 'Judg', RUT: 'Ruth',
  '1SA': '1 Sam', '2SA': '2 Sam', '1KI': '1 Kgs', '2KI': '2 Kgs', '1CH': '1 Chr', '2CH': '2 Chr',
  EZR: 'Ezra', NEH: 'Neh', EST: 'Esth', JOB: 'Job', PSA: 'Ps', PRO: 'Prov', ECC: 'Eccl', SNG: 'Song',
  ISA: 'Isa', JER: 'Jer', LAM: 'Lam', EZK: 'Ezek', DAN: 'Dan', HOS: 'Hos', JOL: 'Joel', AMO: 'Amos',
  OBA: 'Obad', JON: 'Jonah', MIC: 'Mic', NAM: 'Nah', HAB: 'Hab', ZEP: 'Zeph', HAG: 'Hag', ZEC: 'Zech',
  MAL: 'Mal', MAT: 'Matt', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts', ROM: 'Rom', '1CO': '1 Cor',
  '2CO': '2 Cor', GAL: 'Gal', EPH: 'Eph', PHP: 'Phil', COL: 'Col', '1TH': '1 Thes', '2TH': '2 Thes',
  '1TI': '1 Tim', '2TI': '2 Tim', TIT: 'Titus', PHM: 'Phlm', HEB: 'Heb', JAS: 'Jas', '1PE': '1 Pet',
  '2PE': '2 Pet', '1JN': '1 John', '2JN': '2 John', '3JN': '3 John', JUD: 'Jude', REV: 'Rev'
};

// ─────────────────────────────────────────────────────────────
// getVersions — used by the mobile app (GET /bible/versions)
// Returns only isActive versions. Shape is unchanged.
// ─────────────────────────────────────────────────────────────
const getVersions = async () => {
  const settings = await ensureSettings();
  const activeVersions = settings.versions.filter((v: any) => v.isActive);

  return activeVersions.map((v: any) => {
    const vObj = typeof v.toObject === 'function' ? v.toObject() : v;
    return {
      id: vObj.id,
      name: vObj.name,
      abbreviation: vObj.abbreviation,
      isActive: vObj.isActive,
      _id: vObj._id,
      booksCount: vObj.booksCount || null,
      language_tag: 'en',
      youversion_deep_link: vObj.deepLink || `https://www.bible.com/versions/${vObj.id}`,
    };
  });
};

const getVersionMetadata = async (versionId: number) => {
  const settings = await ensureSettings();
  const version = settings.versions.find((v: any) => Number(v.id) === Number(versionId));
  if (!version) return { id: versionId };
  const vObj = typeof (version as any).toObject === 'function' ? (version as any).toObject() : version;
  return {
    id: vObj.id,
    name: vObj.name,
    abbreviation: vObj.abbreviation,
    isActive: vObj.isActive,
  };
};

// ─────────────────────────────────────────────────────────────
// getBooks — mobile app: GET /bible/books?version=:id
// ─────────────────────────────────────────────────────────────
const getBooks = async (versionId: number) => {
  const cacheKey = `books_${versionId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const response = await fetchYouVersion(`/bibles/${versionId}/books`);
  const booksData = response.data || [];

  const books = booksData.map((book: any) => ({
    id: book.id,
    name: book.title,
    full_title: book.full_title || book.title || '',
    abbreviation: book.abbreviation || STANDARD_ABBREVIATIONS[book.id] || book.id,
    testament: book.canon === 'old_testament' ? 'OT' : 'NT',
    chapters_count: book.chapters ? book.chapters.length : 0,
    intro: book.intro || null,
  }));

  cache.set(cacheKey, books, 86400); // 24 hours
  return books;
};

// ─────────────────────────────────────────────────────────────
// getChapters — mobile app: GET /bible/books/:bookId/chapters
// ─────────────────────────────────────────────────────────────
const getChapters = async (versionId: number, bookId: string) => {
  const cacheKey = `chapters_${versionId}_${bookId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const response = await fetchYouVersion(`/bibles/${versionId}/books`);
  const booksData = response.data || [];

  const book = booksData.find((b: any) => b.id === bookId);
  if (!book || !book.chapters) return [];

  const chapters = book.chapters.map((ch: any) => ({
    chapter_number: ch.id,
    passage_id: ch.passage_id,
    verses_count: ch.verses ? ch.verses.length : 0,
  }));

  cache.set(cacheKey, chapters, 86400);
  return chapters;
};

// ─────────────────────────────────────────────────────────────
// getVerses — mobile app: GET /bible/books/:bookId/chapters/:ch
// ─────────────────────────────────────────────────────────────
const getVerses = async (versionId: number, bookId: string, chapter: string) => {
  const cacheKey = `verses_${versionId}_${bookId}_${chapter}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const passageId = `${bookId}.${chapter}`;
  const response = await fetchYouVersion(`/bibles/${versionId}/passages/${passageId}?format=html`);

  const contentHtml = response.content || '';

  const $ = cheerio.load(contentHtml);
  const versesMap = new Map<string, string>();

  let currentVerse = '1';

  $('*').contents().each((_, el) => {
    if (el.type === 'tag' && el.tagName === 'span' && $(el).hasClass('yv-v')) {
      const v = $(el).attr('v');
      if (v) currentVerse = v;
    } else if (el.type === 'text') {
      const text = $(el).text().trim();
      if (
        text.length > 0 &&
        el.parent &&
        el.parent.type === 'tag' &&
        !$(el.parent).hasClass('yv-vlbl') &&
        !$(el.parent).hasClass('yv-c')
      ) {
        const existing = versesMap.get(currentVerse) || '';
        versesMap.set(currentVerse, existing + (existing ? ' ' : '') + text);
      }
    }
  });

  const parsedVerses = Array.from(versesMap.entries()).map(([verse_number, text]) => ({
    verse_number,
    text: text.replace(/\s+/g, ' ').trim(),
  })).filter(v => v.text.length > 0);

  const verses = {
    book: bookId,
    chapter: chapter,
    version: versionId,
    verses: parsedVerses.length > 0
      ? parsedVerses
      : [{ verse_number: '1', text: contentHtml.replace(/<[^>]*>?/gm, '').trim() }],
  };

  cache.set(cacheKey, verses, 3600); // 1 hour
  return verses;
};

// ─────────────────────────────────────────────────────────────
// Admin: getAdminSettings
// Returns full version list (all, not just active) + defaultVersionId
// ─────────────────────────────────────────────────────────────
const getAdminSettings = async () => {
  const settings = await ensureSettings();
  return settings;
};

// ─────────────────────────────────────────────────────────────
// Admin: updateAdminSettings
// Allows admin to toggle isActive and set defaultVersionId
// ─────────────────────────────────────────────────────────────
const updateAdminSettings = async (payload: {
  defaultVersionId?: number;
  // Single-version toggle: { versionId, isActive }
  versionId?: number;
  isActive?: boolean;
  // Legacy: full versions array (kept for backward compat but only isActive is respected)
  versions?: IBibleVersion[];
}) => {
  const settings = await ensureSettings();

  if (payload.defaultVersionId) settings.defaultVersionId = payload.defaultVersionId;

  // Single-version patch (preferred — dashboard sends this)
  if (payload.versionId !== undefined && payload.isActive !== undefined) {
    const existing = settings.versions.find((v: any) => Number(v.id) === Number(payload.versionId));
    if (existing) {
      (existing as any).isActive = payload.isActive;
    }
  }

  // Full versions array (only update isActive, never name/abbreviation)
  if (payload.versions && payload.versionId === undefined) {
    for (const incoming of payload.versions) {
      const existing = settings.versions.find((v: any) => Number(v.id) === Number(incoming.id));
      if (existing) {
        (existing as any).isActive = incoming.isActive;
      }
    }
  }

  await settings.save();
  return settings;
};

// ─────────────────────────────────────────────────────────────
// searchBible
// ─────────────────────────────────────────────────────────────
const searchBible = async (versionId: number, query: string) => {
  try {
    const response = await fetchYouVersion(`/search?query=${encodeURIComponent(query)}&version_id=${versionId}`);
    const resultsList = response.data || [];
    return {
      results: resultsList.map((item: any) => ({
        book: item.book?.id || item.book || '',
        chapter: item.chapter?.number || item.chapter || '',
        verse: item.verse?.number || item.verse || item.reference || '',
        text: (item.text || item.content || '').replace(/<[^>]*>?/gm, '').trim(),
      })),
    };
  } catch (e) {
    return { results: [] };
  }
};

// ─────────────────────────────────────────────────────────────
// testVersionAccess — admin: test if a version ID is accessible
// ─────────────────────────────────────────────────────────────
const testVersionAccess = async (versionId: number) => {
  try {
    await fetchYouVersion(`/bibles/${versionId}/passages/GEN.1?format=html`);
    return { hasAccess: true, versionId };
  } catch (error: any) {
    return { hasAccess: false, versionId, error: error.message };
  }
};

// ─────────────────────────────────────────────────────────────
// checkHealth — tests connectivity + reports counts
// ─────────────────────────────────────────────────────────────
const checkHealth = async () => {
  try {
    const liveVersions = await fetchLiveVersionsFromYouVersion();
    const settings = await BibleSettings.findOne();
    const dbVersionCount = settings?.versions.length || 0;
    const activeCount = settings?.versions.filter((v: any) => v.isActive).length || 0;
    return {
      status: 'Connected',
      live_versions_count: liveVersions.length,
      db_versions_count: dbVersionCount,
      active_versions_count: activeCount,
    };
  } catch (error: any) {
    throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, `Disconnected: ${error.message}`);
  }
};

// ─────────────────────────────────────────────────────────────
// getCacheStats / clearCache
// ─────────────────────────────────────────────────────────────
const getCacheStats = async () => {
  const keys = cache.keys();
  const booksCached = keys.filter(k => k.startsWith('books_')).length;
  const chaptersCached = keys.filter(k => k.startsWith('chapters_')).length;
  const versesCached = keys.filter(k => k.startsWith('verses_')).length;

  return {
    books: booksCached,
    chapters: chaptersCached,
    verses: versesCached,
    total: keys.length,
  };
};

const clearCache = async () => {
  cache.flushAll();
  return { success: true, message: 'Cache cleared successfully' };
};

// ─────────────────────────────────────────────────────────────
// getVerseOfTheDay — mobile app: GET /bible/verse-of-the-day?day=&version=
// YouVersion's daily verse (one per day of the year), with its text in the
// requested version if the church offers it, else the church's default.
// ─────────────────────────────────────────────────────────────
const dayOfYearInLondon = (): number => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const today = Date.UTC(get('year'), get('month') - 1, get('day'));
  return Math.floor((today - Date.UTC(get('year'), 0, 1)) / 86400000) + 1;
};

const resolveVersionId = async (requested?: number): Promise<number> => {
  const settings = await ensureSettings();
  const active = settings.versions.filter((v: any) => v.isActive).map((v: any) => Number(v.id));
  if (requested && active.includes(requested)) return requested;
  if (active.includes(Number(settings.defaultVersionId))) return Number(settings.defaultVersionId);
  if (active.length > 0) return active[0];
  throw new ApiError(StatusCodes.NOT_FOUND, 'No Bible version is enabled');
};

/** "Psalm 23:1", "1 John 4:7-8" -> parts, or null. */
const parseReference = (ref: string) => {
  const m = /^\s*(.+?)\s+(\d+)\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?/.exec(ref || '');
  if (!m) return null;
  return { book: m[1], chapter: Number(m[2]), start: Number(m[3]), end: Number(m[4] || m[3]) };
};

/**
 * The verse of the church's devotional for today, for churches that turned
 * off the automatic verse. Null when the church has no devotional.
 */
const getDevotionalVerse = async (churchId: any, versionId: number) => {
  let devotional: any;
  try {
    devotional = await DevotionalsService.getTodayDevotional(undefined, churchId);
  } catch {
    return null; // no devotional: use the automatic verse
  }
  const text = String(devotional?.scriptureQuote || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const ref = parseReference(devotional.scriptureRef || '');
  let book: any = null;
  if (ref) {
    const books: any[] = (await getBooks(versionId)) as any[];
    const name = ref.book.toLowerCase().replace(/\.$/, '');
    book =
      books.find((b) => [b.name, b.full_title, b.abbreviation, b.id].some((n) => String(n || '').toLowerCase().replace(/\.$/, '') === name)) ||
      books.find((b) => String(b.name || '').toLowerCase().startsWith(name) || name.startsWith(String(b.name || '').toLowerCase()));
  }
  const version = await getVersionMetadata(versionId);

  return {
    source: 'devotional',
    devotional_id: String(devotional.id),
    text,
    reference: devotional.scriptureRef || '',
    book_id: book?.id || null,
    book: book?.name || ref?.book || null,
    chapter: book && ref ? ref.chapter : null,
    verse_start: book && ref ? ref.start : null,
    verse_end: book && ref ? ref.end : null,
    chapters_count: book?.chapters_count || null,
    version: { id: versionId, abbreviation: (version as any).abbreviation || null },
  };
};

/** YouVersion's verse for a day of the year (1-366), cached. */
const getAutoVerse = async (d: number, versionId: number, ttl = 86400): Promise<any> => {
  const cacheKey = `votd_${versionId}_${d}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const votd = await fetchYouVersion(`/verse_of_the_days/${d}`);
  const passageId: string = votd?.passage_id;
  // "GAL.2.20" or "ISA.43.18-19"
  const m = /^([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(passageId || '');
  if (!m) throw new ApiError(StatusCodes.BAD_GATEWAY, 'Unexpected verse of the day');
  const [, bookId, chapter, verseStart, verseEnd] = m;

  const passage = await fetchYouVersion(`/bibles/${versionId}/passages/${passageId}?format=text`);
  const books: any[] = (await getBooks(versionId)) as any[];
  const book = books.find((b) => b.id === bookId);
  const version = await getVersionMetadata(versionId);

  const result = {
    source: 'auto',
    day: d,
    passage_id: passageId,
    text: String(passage?.content || '').replace(/\s+/g, ' ').trim(),
    reference: passage?.reference || `${book?.name || bookId} ${chapter}:${verseStart}${verseEnd ? `-${verseEnd}` : ''}`,
    book_id: bookId,
    book: book?.name || bookId,
    chapter: Number(chapter),
    verse_start: Number(verseStart),
    verse_end: Number(verseEnd || verseStart),
    chapters_count: book?.chapters_count || null,
    version: { id: versionId, abbreviation: (version as any).abbreviation || null },
  };
  if (!result.text) throw new ApiError(StatusCodes.BAD_GATEWAY, 'Verse text unavailable');

  cache.set(cacheKey, result, ttl);
  return result;
};

const getVerseOfTheDay = async (day?: number, requestedVersion?: number, churchId?: any) => {
  const d = day && day >= 1 && day <= 366 ? Math.floor(day) : dayOfYearInLondon();
  const versionId = await resolveVersionId(requestedVersion);

  // A church can turn off the automatic verse to use its devotional's verse.
  if (churchId) {
    const info = await ChurchInfo.findOne({ church: churchId }).select('verse_of_the_day_auto').lean();
    if (info && (info as any).verse_of_the_day_auto === false) {
      const fromDevotional = await getDevotionalVerse(churchId, versionId);
      if (fromDevotional) return fromDevotional;
    }
  }

  return getAutoVerse(d, versionId);
};

/** First day the app showed the automatic verse; the history starts here. */
const VERSE_HISTORY_START = '2026-12-07';

const londonTodayString = (): string => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
};

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Past verses of the day, newest first: one per day from the day the app
 * started showing them up to today, so members can read any they missed.
 * Empty when the church uses its devotionals' verses (those days are in the
 * devotionals list already).
 */
const getVerseHistory = async (requestedVersion?: number, churchId?: any, userId?: string, limit = 60) => {
  if (churchId) {
    const info = await ChurchInfo.findOne({ church: churchId }).select('verse_of_the_day_auto').lean();
    if (info && (info as any).verse_of_the_day_auto === false) return [];
  }
  const versionId = await resolveVersionId(requestedVersion);

  const dates: string[] = [];
  const start = Date.parse(`${VERSE_HISTORY_START}T00:00:00Z`);
  for (let t = Date.parse(`${londonTodayString()}T00:00:00Z`); t >= start && dates.length < limit; t -= 86400000) {
    dates.push(new Date(t).toISOString().split('T')[0]);
  }

  const readDates = new Set<string>();
  if (userId && dates.length) {
    const reads = await VerseRead.find({ userId, date: { $in: dates } }).select('date').lean();
    reads.forEach((r: any) => readDates.add(r.date));
  }

  const items: any[] = [];
  // A few at a time so a long history does not flood YouVersion
  for (let i = 0; i < dates.length; i += 5) {
    const chunk = await Promise.all(
      dates.slice(i, i + 5).map(async (date) => {
        const dt = new Date(`${date}T00:00:00Z`);
        const dayOfYear = Math.floor((dt.getTime() - Date.UTC(dt.getUTCFullYear(), 0, 1)) / 86400000) + 1;
        try {
          // Past days never change: keep them for a week
          const verse = await getAutoVerse(dayOfYear, versionId, i === 0 ? 86400 : 604800);
          return {
            ...verse,
            date,
            day_label: DAY_NAMES[dt.getUTCDay()],
            date_label: `${MONTH_NAMES[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`,
            is_read: readDates.has(date),
          };
        } catch (e) {
          console.error(`[Bible] Verse history: no verse for ${date}`, e);
          return null;
        }
      })
    );
    chunk.forEach((c) => c && items.push(c));
  }
  return items;
};

/** Records that a member opened today's verse (once per day). */
const markVerseOfTheDayRead = async (userId: string, churchId?: any) => {
  const date = new Date().toISOString().split('T')[0];
  await VerseRead.updateOne(
    { userId, date },
    { $setOnInsert: { userId, date, readAt: new Date(), ...(churchId ? { church: churchId } : {}) } },
    { upsert: true }
  );
  return { date };
};

// ─────────────────────────────────────────────────────────────
// Exports
// ─────────────────────────────────────────────────────────────
export const BibleService = {
  getVerseOfTheDay,
  markVerseOfTheDayRead,
  getVerseHistory,
  getBooks,
  getChapters,
  getVerses,
  getVersions,
  getVersionMetadata,
  searchBible,
  testVersionAccess,
  checkHealth,
  getAdminSettings,
  updateAdminSettings,
  getCacheStats,
  clearCache,
  syncVersions,
};
