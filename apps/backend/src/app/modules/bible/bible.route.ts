import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import optionalAuth from '../../middlewares/optionalAuth';
import { BibleController } from './bible.controller';

const router = express.Router();

// Public routes for mobile app (DO NOT CHANGE — app cannot be updated)
router.get('/health', BibleController.checkHealth);
router.get('/versions', BibleController.getVersions);
router.get('/books', BibleController.getBooks);
router.get('/books/:bookId/chapters', BibleController.getChapters);
router.get('/books/:bookId/chapters/:chapter', BibleController.getVerses);
router.get('/search', BibleController.searchBible);
router.get('/verse-of-the-day', BibleController.getVerseOfTheDay);
router.get('/verse-of-the-day/history', optionalAuth, BibleController.getVerseHistory);
router.post(
  '/verse-of-the-day/read',
  auth(USER_ROLES.USER, USER_ROLES.GUEST, USER_ROLES.ADMIN, USER_ROLES.CHURCH_ADMIN, USER_ROLES.SUPER_ADMIN),
  BibleController.markVerseOfTheDayRead
);

// Admin routes. Reading settings/cache stats stays public (read-only);
// anything that changes data or spends YouVersion API quota needs an admin.
const admin = auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN);
router.get('/settings', BibleController.getAdminSettings);
router.get('/cache-stats', BibleController.getCacheStats);
router.patch('/settings', admin, BibleController.updateAdminSettings);
router.get('/versions/:versionId/access', admin, BibleController.testVersionAccess);
router.post('/clear-cache', admin, BibleController.clearCache);
router.post('/sync-versions', admin, BibleController.syncVersions); // Syncs live YouVersion list into DB

export const BibleRoutes = router;
