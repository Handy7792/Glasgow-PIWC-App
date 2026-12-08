import 'package:flutter/widgets.dart';
import 'package:get/get.dart';
import 'package:handy/config/routes/app_pages.dart';
import 'package:handy/core/services/api_client.dart';
import 'package:handy/core/services/storage_service.dart';
import 'package:handy/core/utils/helpers.dart';
import 'package:handy/config/constants/api_constants.dart';
import 'package:handy/data/models/devotional_model.dart';
import 'package:handy/modules/home/controllers/home_controller.dart';
import 'package:handy/modules/home/views/verse_of_the_day.dart';

/// A past verse of the day (the one the home screen showed that day).
class VerseHistoryItem {
  final DailyVerse verse;

  /// YYYY-MM-DD
  final String date;
  final String dayLabel;
  final String dateLabel;
  final bool isRead;

  const VerseHistoryItem({
    required this.verse,
    required this.date,
    required this.dayLabel,
    required this.dateLabel,
    required this.isRead,
  });

  static VerseHistoryItem? fromJson(Map<String, dynamic> j) {
    final verse = DailyVerse.fromJson(j);
    final date = (j['date'] ?? '').toString();
    if (verse == null || date.isEmpty) return null;
    return VerseHistoryItem(
      verse: verse,
      date: date,
      dayLabel: (j['day_label'] ?? '').toString(),
      dateLabel: (j['date_label'] ?? date).toString(),
      isRead: j['is_read'] == true,
    );
  }
}

/// One row of the Devotionals list: a devotional or a verse of the day.
class DevotionalFeedEntry {
  final DevotionalModel? devotional;
  final VerseHistoryItem? verse;

  const DevotionalFeedEntry.devotional(DevotionalModel this.devotional) : verse = null;
  const DevotionalFeedEntry.verse(VerseHistoryItem this.verse) : devotional = null;

  String get date => verse?.date ?? devotional?.dateISO ?? '';
}

class DevotionalsController extends GetxController {
  final ApiClient apiClient = Get.find<ApiClient>();

  final isLoading = false.obs;
  final isLoadMore = false.obs;
  final devotionalsList = <DevotionalModel>[].obs;
  final verseHistory = <VerseHistoryItem>[].obs;

  /// Devotionals and daily verses together, newest day first.
  final feed = <DevotionalFeedEntry>[].obs;

  int currentPage = 1;
  int totalPages = 1;
  final int limit = 10;

  final ScrollController scrollController = ScrollController();

  @override
  void onInit() {
    super.onInit();
    fetchDevotionals();
    fetchVerseHistory();
    scrollController.addListener(_scrollListener);
  }

  void _scrollListener() {
    if (scrollController.position.pixels >=
        scrollController.position.maxScrollExtent - 50) {
      if (!isLoading.value && !isLoadMore.value && currentPage < totalPages) {
        loadMoreDevotionals();
      }
    }
  }

  Future<void> fetchDevotionals({bool isRefresh = false}) async {
    if (isRefresh) {
      currentPage = 1;
    }

    if (currentPage == 1) {
      isLoading.value = true;
    } else {
      isLoadMore.value = true;
    }

    try {
      final response = await apiClient.getData(
        '${ApiConstants.devotionalsList}?page=$currentPage&limit=$limit',
      );
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data['data'] != null) {
          final responseData = DevotionalsResponseModel.fromJson(
            response.data['data'],
          );
          final items = responseData.devotionals;

          if (currentPage == 1) {
            devotionalsList.assignAll(items);
          } else {
            devotionalsList.addAll(items);
          }

          final total = responseData.total;
          totalPages = (total / limit).ceil();
          if (totalPages == 0) totalPages = 1;
        }
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching devotionals: $e');
    } finally {
      _buildFeed();
      isLoading.value = false;
      isLoadMore.value = false;
    }
  }

  Future<void> fetchVerseHistory() async {
    try {
      final version = await StorageService.getInt(HomeController.bibleVersionKey);
      final response = await apiClient.getData(
        '${ApiConstants.bibleVerseOfTheDayHistory}${version > 0 ? '?version=$version' : ''}',
      );
      if ((response.statusCode == 200 || response.statusCode == 201) &&
          response.data['data'] is List) {
        verseHistory.assignAll(
          (response.data['data'] as List)
              .whereType<Map>()
              .map((j) => VerseHistoryItem.fromJson(Map<String, dynamic>.from(j)))
              .whereType<VerseHistoryItem>(),
        );
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching verse history: $e');
    } finally {
      _buildFeed();
    }
  }

  /// Merges both lists by day, newest first. While older devotionals are
  /// still to load, verses older than the last loaded devotional wait, so
  /// the list stays in date order as more pages come in.
  void _buildFeed() {
    final hasMore = currentPage < totalPages;
    final dated = devotionalsList.map((d) => d.dateISO ?? '').where((d) => d.isNotEmpty);
    final oldestLoaded = dated.isEmpty ? null : dated.reduce((a, b) => a.compareTo(b) < 0 ? a : b);

    final entries = <DevotionalFeedEntry>[
      ...devotionalsList.map(DevotionalFeedEntry.devotional),
      ...verseHistory
          .where((v) => !hasMore || oldestLoaded == null || v.date.compareTo(oldestLoaded) >= 0)
          .map(DevotionalFeedEntry.verse),
    ];
    // Newest day first; on the same day the verse comes first.
    entries.sort((a, b) {
      final byDate = b.date.compareTo(a.date);
      if (byDate != 0) return byDate;
      return (a.verse != null ? 0 : 1) - (b.verse != null ? 0 : 1);
    });
    feed.assignAll(entries);
  }

  Future<void> loadMoreDevotionals() async {
    currentPage++;
    await fetchDevotionals();
  }

  Future<void> refreshData() async {
    await Future.wait([
      fetchDevotionals(isRefresh: true),
      fetchVerseHistory(),
    ]);
  }

  /// Opens a past verse of the day in the Bible, highlighted. Reading
  /// today's one counts towards the week ring on the home screen.
  Future<void> openVerse(VerseHistoryItem item) async {
    final now = DateTime.now();
    final today =
        '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    if (item.date == today && Get.isRegistered<HomeController>()) {
      Get.find<HomeController>().markVerseOfTheDayRead();
    }

    final v = item.verse;
    if (!v.hasChapter || v.versionId == null) return;
    await Get.toNamed(AppRoutes.BIBLE_VERSES, arguments: {
      'bookId': v.bookId,
      'book': v.book,
      'chapter': v.chapter,
      'versionId': v.versionId,
      if (v.chaptersCount != null) 'maxChapters': v.chaptersCount,
      'highlightStart': v.verseStart,
      'highlightEnd': v.verseEnd,
    });
    fetchVerseHistory(); // show the new read state
  }

  @override
  void onClose() {
    scrollController.dispose();
    super.onClose();
  }
}
