import 'package:flutter/foundation.dart';

class ApiConstants {
  // Base URL
  // - Release builds (flutter build apk/appbundle/ipa): the live API.
  // - Debug runs (flutter run): the local backend. On a USB-connected phone run
  //   `adb reverse tcp:5000 tcp:5000` first.
  // - Override either: flutter run --dart-define=API_URL=http://192.168.1.20:5000/api/v1
  static const String productionUrl = 'https://api.copukscotland.org/api/v1';
  static const String localUrl = 'http://localhost:5000/api/v1';
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: kReleaseMode ? productionUrl : localUrl,
  );

  /// Server root without /api/v1, for files the API serves (e.g. /uploads/...).
  static String get hostUrl => baseUrl.replaceAll('/api/v1', '');
  // static const String apiVersion = '/api/v1';

  // Auth Endpoints
  static const String deviceInit = '/auth/device-init';
  static const String login = '/auth/login';
  static const String register = '/user/register';
  static const String signup = '/auth/signup';
  static const String logout = '/auth/logout';
  static const String refreshToken = '/auth/refresh';
  static const String forgotPassword = '/auth/forget-password';

  static const String deviceToken = '/notifications/save-token';

  // User Endpoints
  static const String profile = '/user/profile';
  static const String updateProfile = '/user/update';
  static const String deleteAccount = '/user/delete-account';

  // Auth Endpoints - Recovery & Verification
  static const String resetPassword = '/auth/reset-password';
  static const String changePassword = '/auth/change-password';
  static const String verifyEmail = '/auth/verify-email';
  static const String resendVerifyEmail = '/auth/resend-verify-email';

  //products
  static const String products = '/product';

  // Sermons
  static const String sermons = '/sermons';
  static const String latestSermons = '/sermons/latest';
  static const String sermonCategories = '/sermon-category';

  // Additional Profile Endpoints
  static const String favoriteSermons = '/user/profile/favorite-sermons';

  // Giving
  static const String givingProfileSummary = '/giving/profile-summary';
  static const String givingTotalThisYear = '/giving/total-this-year';
  static const String givingFunds = '/giving/funds';
  static const String givingRecord = '/giving/record';
  static const String givingBankDetails = '/giving/bank-details';
  static const String givingHistory = '/giving/history';
  //Events
  static const String events = '/events';
  static const String latestEvents = '/events/latest';
  static const String eventsCategories = '/events/categories';
  static const String eventsHistory = '/events/history';
  static String eventDetails(String id) => '/events/$id';
  static String eventRsvp(String id) => '/events/$id/rsvp';

  // Church Info
  static const String contactAndMission = '/church-info/contact-and-mission';

  // Devotionals
  static const String devotionalsProfileSummary =
      '/devotionals/profile-summary';
  static const String devotionalsList = '/devotionals';
  static const String devotionalToday = '/devotionals/today';
  static String devotionalById(String id) => '/devotionals/$id';
  static String markDevotionalRead(String id) => '/devotionals/$id/read';

  // Community
  static const String communityList = '/community';

  // Church Info
  static const String churchInfo = '/church-info';
  static const String feedback = '/feedback';

  // Watch Live
  static const String youtubeStatus = '/watch-live/youtube/status';
  static const String youtubeRecent = '/watch-live/youtube/recent';
  static const String youtubeChannel = '/watch-live/youtube/channel';
  static const String serviceInfo = '/watch-live/service-info';
  static const String watchLivePlatforms = '/watch-live/platforms';

  // Bible
  static const String bibleVersions = '/bible/versions';
  static const String bibleBooks = '/bible/books';
  static const String bibleVerseOfTheDay = '/bible/verse-of-the-day';
  static const String bibleVerseOfTheDayRead = '/bible/verse-of-the-day/read';
  static const String bibleVerseOfTheDayHistory = '/bible/verse-of-the-day/history';
  static const String bibleSettings = '/bible/settings';
  static String bibleChapters(String bookId, int versionId) =>
      '/bible/books/$bookId/chapters?version=$versionId';
  static String bibleVerses(String bookId, int chapter, int versionId) =>
      '/bible/books/$bookId/chapters/$chapter?version=$versionId';

  // Prayer Wall
  static const String prayerRequests = '/prayer/requests';
  static const String myPrayerRequests = '/prayer/requests/mine';

  // Church lock: the member's saved church and requests to change it
  static const String churchAccess = '/church-requests/me/access';
  static const String myChurch = '/church-requests/me/church';
  static const String churchRequests = '/church-requests';
  static String prayForRequest(String id) => '/prayer/requests/$id/pray';
  static String prayerRequest(String id) => '/prayer/requests/$id';
  static String reportPrayerRequest(String id) => '/prayer/requests/$id/report';
}
