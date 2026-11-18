import { ApiAccessConfig } from '../app/modules/apiKey/apiKey.model';

interface ISeedEndpoint {
  category: string;
  name: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  description: string;
  isPublicApi?: boolean;
}

const defaultEndpoints: ISeedEndpoint[] = [
  // ─── Sermons ───
  {
    category: 'Sermons',
    name: 'Get All Sermons',
    endpoint: '/api/v1/sermons',
    method: 'GET',
    description: 'Retrieve paginated list of sermons with search, filters, and categories',
  },
  {
    category: 'Sermons',
    name: 'Get Latest Sermons',
    endpoint: '/api/v1/sermons/latest',
    method: 'GET',
    description: 'Retrieve the most recent sermons for highlights and widgets',
  },
  {
    category: 'Sermons',
    name: 'Get Single Sermon',
    endpoint: '/api/v1/sermons/:id',
    method: 'GET',
    description: 'Retrieve detailed information for a specific sermon by ID',
  },
  {
    category: 'Sermons',
    name: 'Create Sermon',
    endpoint: '/api/v1/sermons',
    method: 'POST',
    description: 'Publish a new sermon record with title, speaker, date, and media links',
  },
  {
    category: 'Sermons',
    name: 'Update Sermon',
    endpoint: '/api/v1/sermons/:id',
    method: 'PATCH',
    description: 'Update metadata or media link for an existing sermon',
  },
  {
    category: 'Sermons',
    name: 'Delete Sermon',
    endpoint: '/api/v1/sermons/:id',
    method: 'DELETE',
    description: 'Permanently remove a sermon from the database',
  },

  // ─── Sermon Categories ───
  {
    category: 'Sermon Categories',
    name: 'Get Sermon Categories',
    endpoint: '/api/v1/sermon-category',
    method: 'GET',
    description: 'List all sermon categories and series',
  },
  {
    category: 'Sermon Categories',
    name: 'Create Sermon Category',
    endpoint: '/api/v1/sermon-category',
    method: 'POST',
    description: 'Add a new sermon category or series taxonomy',
  },
  {
    category: 'Sermon Categories',
    name: 'Update Sermon Category',
    endpoint: '/api/v1/sermon-category/:id',
    method: 'PATCH',
    description: 'Edit a sermon category name or description',
  },
  {
    category: 'Sermon Categories',
    name: 'Delete Sermon Category',
    endpoint: '/api/v1/sermon-category/:id',
    method: 'DELETE',
    description: 'Remove a sermon category',
  },

  // ─── Events ───
  {
    category: 'Events',
    name: 'Get Upcoming Events',
    endpoint: '/api/v1/events',
    method: 'GET',
    description: 'Retrieve list of upcoming church events and schedules',
  },
  {
    category: 'Events',
    name: 'Get Latest Events',
    endpoint: '/api/v1/events/latest',
    method: 'GET',
    description: 'Retrieve featured and upcoming highlight events',
  },
  {
    category: 'Events',
    name: 'Get Event Categories',
    endpoint: '/api/v1/events/categories',
    method: 'GET',
    description: 'List all categories for church events',
  },
  {
    category: 'Events',
    name: 'Get Event History',
    endpoint: '/api/v1/events/history',
    method: 'GET',
    description: 'List past church events archive',
  },
  {
    category: 'Events',
    name: 'Get Single Event',
    endpoint: '/api/v1/events/:id',
    method: 'GET',
    description: 'Retrieve complete details for a single event by ID',
  },
  {
    category: 'Events',
    name: 'Create Event',
    endpoint: '/api/v1/events',
    method: 'POST',
    description: 'Create a new calendar event with date, time, venue, and banner',
  },
  {
    category: 'Events',
    name: 'Update Event',
    endpoint: '/api/v1/events/:id',
    method: 'PATCH',
    description: 'Update details or timing for an existing event',
  },
  {
    category: 'Events',
    name: 'Delete Event',
    endpoint: '/api/v1/events/:id',
    method: 'DELETE',
    description: 'Delete an event from the church calendar',
  },
  {
    category: 'Events',
    name: 'Create Event Category',
    endpoint: '/api/v1/events/categories',
    method: 'POST',
    description: 'Create a new event classification category',
  },
  {
    category: 'Events',
    name: 'Update Event Category',
    endpoint: '/api/v1/events/categories/:id',
    method: 'PATCH',
    description: 'Update an existing event category',
  },
  {
    category: 'Events',
    name: 'Delete Event Category',
    endpoint: '/api/v1/events/categories/:id',
    method: 'DELETE',
    description: 'Delete an event category',
  },

  // ─── Devotionals ───
  {
    category: 'Devotionals',
    name: 'Get Devotionals List',
    endpoint: '/api/v1/devotionals',
    method: 'GET',
    description: 'List daily devotionals with pagination and date filter',
  },
  {
    category: 'Devotionals',
    name: 'Get Today Devotional',
    endpoint: '/api/v1/devotionals/today',
    method: 'GET',
    description: 'Retrieve the active devotional assigned for today',
  },
  {
    category: 'Devotionals',
    name: 'Get Single Devotional',
    endpoint: '/api/v1/devotionals/:id',
    method: 'GET',
    description: 'Retrieve devotional article, scripture verse, and prayer',
  },
  {
    category: 'Devotionals',
    name: 'Create Devotional',
    endpoint: '/api/v1/devotionals',
    method: 'POST',
    description: 'Publish a new devotional with scripture, body content, and date',
  },
  {
    category: 'Devotionals',
    name: 'Update Devotional',
    endpoint: '/api/v1/devotionals/:id',
    method: 'PATCH',
    description: 'Edit devotional content, title, or reading date',
  },
  {
    category: 'Devotionals',
    name: 'Delete Devotional',
    endpoint: '/api/v1/devotionals/:id',
    method: 'DELETE',
    description: 'Remove a devotional record',
  },

  // ─── Bible ───
  {
    category: 'Bible',
    name: 'Bible Versions',
    endpoint: '/api/v1/bible/versions',
    method: 'GET',
    description: 'List available Bible translations and versions',
  },
  {
    category: 'Bible',
    name: 'Bible Books',
    endpoint: '/api/v1/bible/books',
    method: 'GET',
    description: 'Get list of Old and New Testament books',
  },
  {
    category: 'Bible',
    name: 'Book Chapters',
    endpoint: '/api/v1/bible/books/:bookId/chapters',
    method: 'GET',
    description: 'List chapters for a specific book',
  },
  {
    category: 'Bible',
    name: 'Chapter Verses',
    endpoint: '/api/v1/bible/books/:bookId/chapters/:chapter',
    method: 'GET',
    description: 'Fetch all verses for a given book and chapter number',
  },
  {
    category: 'Bible',
    name: 'Bible Search',
    endpoint: '/api/v1/bible/search',
    method: 'GET',
    description: 'Search scripture by keywords or references',
  },
  {
    category: 'Bible',
    name: 'Clear Bible Cache',
    endpoint: '/api/v1/bible/clear-cache',
    method: 'POST',
    description: 'Clear cached scripture chapters from memory',
  },
  {
    category: 'Bible',
    name: 'Sync Bible Versions',
    endpoint: '/api/v1/bible/sync-versions',
    method: 'POST',
    description: 'Synchronize version list from YouVersion API',
  },

  // ─── Prayer ───
  {
    category: 'Prayer',
    name: 'Get Prayer Requests',
    endpoint: '/api/v1/prayer/requests',
    method: 'GET',
    description: 'List community prayer wall requests with prayer counts',
  },
  {
    category: 'Prayer',
    name: 'Get Single Prayer Request',
    endpoint: '/api/v1/prayer/requests/:id',
    method: 'GET',
    description: 'Get details of a specific prayer request',
  },
  {
    category: 'Prayer',
    name: 'Create Prayer Request',
    endpoint: '/api/v1/prayer/requests',
    method: 'POST',
    description: 'Submit a new prayer intention to the church prayer wall',
  },
  {
    category: 'Prayer',
    name: 'Pray For Request',
    endpoint: '/api/v1/prayer/requests/:id/pray',
    method: 'POST',
    description: 'Increment prayer count ("I prayed for this") for a request',
  },
  {
    category: 'Prayer',
    name: 'Update Prayer Request',
    endpoint: '/api/v1/prayer/requests/:id',
    method: 'PATCH',
    description: 'Update prayer request status or description',
  },
  {
    category: 'Prayer',
    name: 'Delete Prayer Request',
    endpoint: '/api/v1/prayer/requests/:id',
    method: 'DELETE',
    description: 'Delete a prayer request from the prayer wall',
  },

  // ─── Community ───
  {
    category: 'Community',
    name: 'Get Community Groups',
    endpoint: '/api/v1/community',
    method: 'GET',
    description: 'List church fellowship groups, cell groups, and ministries',
  },
  {
    category: 'Community',
    name: 'Get Community Group by ID',
    endpoint: '/api/v1/community/:id',
    method: 'GET',
    description: 'Get details, leadership info, and meeting time of a group',
  },
  {
    category: 'Community',
    name: 'Create Community Group',
    endpoint: '/api/v1/community',
    method: 'POST',
    description: 'Create a new church fellowship or ministry group',
  },
  {
    category: 'Community',
    name: 'Update Community Group',
    endpoint: '/api/v1/community/:id',
    method: 'PATCH',
    description: 'Update fellowship group details or leader contacts',
  },
  {
    category: 'Community',
    name: 'Reorder Community Groups',
    endpoint: '/api/v1/community/reorder',
    method: 'PATCH',
    description: 'Update display sort order of fellowship groups',
  },
  {
    category: 'Community',
    name: 'Delete Community Group',
    endpoint: '/api/v1/community/:id',
    method: 'DELETE',
    description: 'Remove a fellowship group from the community listing',
  },

  // ─── Watch Live ───
  {
    category: 'Watch Live',
    name: 'YouTube Live Status',
    endpoint: '/api/v1/watch-live/youtube/status',
    method: 'GET',
    description: 'Check if church is currently streaming live on YouTube',
  },
  {
    category: 'Watch Live',
    name: 'Recent YouTube Videos',
    endpoint: '/api/v1/watch-live/youtube/recent',
    method: 'GET',
    description: 'Fetch recent video uploads from the church YouTube channel',
  },
  {
    category: 'Watch Live',
    name: 'Streaming Platforms',
    endpoint: '/api/v1/watch-live/platforms',
    method: 'GET',
    description: 'Get list of configured broadcast channels (YouTube, Facebook, etc.)',
  },
  {
    category: 'Watch Live',
    name: 'Sunday Service Info',
    endpoint: '/api/v1/watch-live/service-info',
    method: 'GET',
    description: 'Get current Sunday service time, countdown, and title',
  },
  {
    category: 'Watch Live',
    name: 'Add Streaming Platform',
    endpoint: '/api/v1/watch-live/platforms',
    method: 'POST',
    description: 'Register a new live broadcast platform link',
  },
  {
    category: 'Watch Live',
    name: 'Update Streaming Platform',
    endpoint: '/api/v1/watch-live/platforms/:id',
    method: 'PATCH',
    description: 'Edit a streaming platform details or stream URL',
  },
  {
    category: 'Watch Live',
    name: 'Delete Streaming Platform',
    endpoint: '/api/v1/watch-live/platforms/:id',
    method: 'DELETE',
    description: 'Remove a streaming platform',
  },

  // ─── Church Info ───
  {
    category: 'Church Info',
    name: 'Get Church Info',
    endpoint: '/api/v1/church-info',
    method: 'GET',
    description: 'Retrieve church profile, contact numbers, address, and hours',
  },
  {
    category: 'Church Info',
    name: 'Contact & Mission',
    endpoint: '/api/v1/church-info/contact-and-mission',
    method: 'GET',
    description: 'Get church mission statement, vision, and core values',
  },
  {
    category: 'Church Info',
    name: 'Update Church Info',
    endpoint: '/api/v1/church-info/admin',
    method: 'PUT',
    description: 'Update official church information, vision, address, and contact info',
  },

  // ─── Legal ───
  {
    category: 'Legal',
    name: 'Get Legal Document',
    endpoint: '/api/v1/legal/:type',
    method: 'GET',
    description: 'Retrieve privacy-policy, terms-and-conditions, or delete-account content',
  },
  {
    category: 'Legal',
    name: 'Update Legal Document',
    endpoint: '/api/v1/legal/:type',
    method: 'PUT',
    description: 'Update legal agreement or privacy policy markdown content',
  },
];

export const seedApiCatalog = async (): Promise<void> => {
  try {
    const operations = defaultEndpoints.map(item => ({
      updateOne: {
        filter: { endpoint: item.endpoint, method: item.method },
        update: {
          $setOnInsert: {
            category: item.category,
            name: item.name,
            endpoint: item.endpoint,
            method: item.method,
            description: item.description,
            isPublicApi: item.isPublicApi !== undefined ? item.isPublicApi : true,
          },
        },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await ApiAccessConfig.bulkWrite(operations);
      console.log(`[API Catalog] Initialized ${operations.length} endpoints in catalog`);
    }
  } catch (error) {
    console.error('[API Catalog] Error seeding catalog:', error);
  }
};
