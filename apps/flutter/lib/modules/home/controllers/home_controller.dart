import 'dart:async';

import 'package:get/get.dart';
import 'package:handy/data/models/watch_live_models.dart';
import 'package:handy/modules/home/views/verse_of_the_day.dart';
import 'package:handy/data/models/events_model.dart';
import 'package:handy/data/models/home_model.dart';
import 'package:handy/data/models/contact_mission_model.dart';
import 'package:handy/core/services/storage_service.dart';

import 'package:handy/core/services/api_client.dart';
import 'package:handy/core/services/church_service.dart';
import 'package:handy/core/utils/helpers.dart';
import 'package:handy/config/constants/api_constants.dart';

class HomeController extends GetxController {
  final ApiClient apiClient = Get.find<ApiClient>();

  final expandedIndex = (-1).obs;
  final devotionalProgress = 0.obs;

  final isLoadingSermon = false.obs;
  final latestSermon = Rxn<LatestSermonModel>();

  final isLoadingEvents = false.obs;
  final latestEvents = <EventModel>[].obs;

  final isLoadingContact = false.obs;
  final contactMission = Rxn<ContactMissionModel>();

  final isLoadingDevotional = false.obs;

  /// Today's verse; starts as the built-in one, replaced by YouVersion's.
  final verseOfTheDay = DailyVerse.builtIn().obs;

  /// Bible version the member last chose in the Bible screen.
  static const bibleVersionKey = 'bibleVersionId';

  /// YouTube live status (drives the "Live now" card).
  final youtubeStatus = Rxn<YoutubeStatusModel>();

  /// Ticks every 30s so the countdown and live state stay current.
  final now = DateTime.now().obs;
  Timer? _clock;

  /// Sunday service start/end as minutes after midnight, from the church's
  /// schedule ("10:00,12:30"). Null when the church has not set a time.
  ({int start, int end})? get serviceMinutes {
    final schedule = contactMission.value?.sundayService;
    if (schedule == null || schedule.trim().isEmpty) return null;
    final times = schedule
        .split(',')
        .map((t) => _parseMinutes(t.trim()))
        .whereType<int>()
        .toList();
    if (times.isEmpty) return null;
    final start = times.first;
    final end = times.length > 1 && times[1] > start ? times[1] : start + 150;
    return (start: start, end: end);
  }

  static int? _parseMinutes(String t) {
    final m = RegExp(r'^(\d{1,2}):(\d{2})\s*([aApP][mM])?$').firstMatch(t);
    if (m == null) return null;
    var hour = int.parse(m.group(1)!);
    final minute = int.parse(m.group(2)!);
    final period = m.group(3)?.toLowerCase();
    if (period == 'pm' && hour < 12) hour += 12;
    if (period == 'am' && hour == 12) hour = 0;
    if (hour > 23 || minute > 59) return null;
    return hour * 60 + minute;
  }

  /// Start of this Sunday's service, or next Sunday's once today's has ended.
  DateTime? get nextServiceStart {
    final mins = serviceMinutes;
    if (mins == null) return null;
    final n = now.value;
    final today = DateTime(n.year, n.month, n.day);
    var day = today.add(Duration(days: (DateTime.sunday - n.weekday) % 7));
    var start = day.add(Duration(minutes: mins.start));
    if (!n.isBefore(day.add(Duration(minutes: mins.end)))) {
      day = day.add(const Duration(days: 7));
      start = day.add(Duration(minutes: mins.start));
    }
    return start;
  }

  DateTime? get nextServiceEnd {
    final mins = serviceMinutes;
    final start = nextServiceStart;
    if (mins == null || start == null) return null;
    return start.add(Duration(minutes: mins.end - mins.start));
  }

  /// Live when YouTube says so, or during the Sunday service hours.
  bool get isServiceLive {
    if (youtubeStatus.value?.isLive == true) return true;
    final start = nextServiceStart;
    final end = nextServiceEnd;
    if (start == null || end == null) return false;
    final n = now.value;
    return !n.isBefore(start) && n.isBefore(end);
  }

  String get formattedSundayService {
    final schedule = contactMission.value?.sundayService;
    if (schedule == null || schedule.isEmpty) {
      return 'Sunday · No schedule';
    }
    final times = schedule.split(',').map((t) {
      try {
        final parts = t.trim().split(':');
        if (parts.length >= 2) {
          int hour = int.parse(parts[0]);
          int minute = int.parse(parts[1]);
          String period = hour >= 12 ? 'PM' : 'AM';
          hour = hour % 12;
          if (hour == 0) hour = 12;
          return '$hour:${minute.toString().padLeft(2, '0')} $period';
        }
      } catch (_) {}
      return t.trim();
    }).join(' - ');
    return 'Sunday · $times';
  }
  @override
  void onInit() {
    super.onInit();
    fetchLatestSermon();
    fetchLatestEvents();
    fetchContactAndMission();
    fetchLiveStatus();
    fetchVerseOfTheDay();
    _clock = Timer.periodic(const Duration(seconds: 30), (_) => now.value = DateTime.now());

    // Guests have an account too, so everyone gets a weekly count.
    fetchDevotionalSummary();

    try {
      if (Get.isRegistered<ChurchService>()) {
        ever(Get.find<ChurchService>().activeChurchRx, (_) {
          refreshHome();
        });
      }
    } catch (_) {}
  }

  @override
  void onClose() {
    _clock?.cancel();
    super.onClose();
  }

  Future<void> fetchVerseOfTheDay() async {
    final today = DateTime.now();
    final day = DateTime(today.year, today.month, today.day)
            .difference(DateTime(today.year))
            .inDays +
        1;
    try {
      final version = await StorageService.getInt(bibleVersionKey);
      final response = await apiClient.getData(
        '${ApiConstants.bibleVerseOfTheDay}?day=$day${version > 0 ? '&version=$version' : ''}',
      );
      if ((response.statusCode == 200 || response.statusCode == 201) &&
          response.data['data'] is Map) {
        final verse = DailyVerse.fromJson(Map<String, dynamic>.from(response.data['data']));
        if (verse != null) {
          verseOfTheDay.value = verse;
          return;
        }
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching verse of the day: $e');
    }
    verseOfTheDay.value = DailyVerse.builtIn(today);
  }

  Future<void> fetchLiveStatus() async {
    try {
      final response = await apiClient.getData(ApiConstants.youtubeStatus);
      if ((response.statusCode == 200 || response.statusCode == 201) &&
          response.data['data'] is Map) {
        youtubeStatus.value = YoutubeStatusModel.fromJson(
          Map<String, dynamic>.from(response.data['data']),
        );
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching live status: $e');
    }
  }

  /// Counts today as a day of reading (once per day), then refreshes the ring.
  Future<void> markVerseOfTheDayRead() async {
    try {
      await apiClient.postData(ApiConstants.bibleVerseOfTheDayRead, {});
    } catch (e) {
      Helpers.showDebugLog('Error marking verse of the day read: $e');
    }
    await fetchDevotionalSummary();
  }

  Future<void> fetchDevotionalSummary() async {
    isLoadingDevotional.value = true;
    try {
      final response = await apiClient.getData(ApiConstants.devotionalsProfileSummary);
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data['data'] != null) {
          // Days this week with the verse of the day or a devotional read.
          final weekly = int.tryParse('${response.data['data']['weekly_progress']}') ?? 0;
          devotionalProgress.value = weekly.clamp(0, 7);
        }
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching devotional summary: $e');
    } finally {
      isLoadingDevotional.value = false;
    }
  }

  Future<void> fetchContactAndMission() async {
    isLoadingContact.value = true;
    try {
      final response = await apiClient.getData(ApiConstants.contactAndMission);
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data['data'] != null) {
          contactMission.value = ContactMissionModel.fromJson(response.data['data']);
        }
      }
    } catch (e) {
      Helpers.showDebugLog('Error fetching contact & mission: $e');
    } finally {
      isLoadingContact.value = false;
    }
  }

  Future<void> fetchLatestEvents() async {
    isLoadingEvents.value = true;
    try {
      final response = await apiClient.getData(
        '${ApiConstants.latestEvents}?limit=2',
      );
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data['data'] != null && response.data['data'] is List) {
          final List data = response.data['data'];
          if (data.isNotEmpty) {
            latestEvents.value = data.map((e) => EventModel.fromJson(e)).toList();
          } else {
            latestEvents.clear();
          }
        } else {
          latestEvents.clear();
        }
      } else {
        latestEvents.clear();
      }
    } catch (e) {
      latestEvents.clear();
      Helpers.showDebugLog('Error fetching latest events: $e');
    } finally {
      isLoadingEvents.value = false;
    }
  }

  Future<void> fetchLatestSermon() async {
    isLoadingSermon.value = true;
    try {
      final response = await apiClient.getData(ApiConstants.latestSermons);
      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = response.data['data'];
        if (data != null && data is List && data.isNotEmpty) {
          final item = data[0];
          if (item != null && item is Map && (item['_id'] != null || item['id'] != null)) {
            latestSermon.value = LatestSermonModel.fromJson(item as Map<String, dynamic>);
          } else {
            latestSermon.value = null;
          }
        } else {
          latestSermon.value = null;
        }
      } else {
        latestSermon.value = null;
      }
    } catch (e) {
      latestSermon.value = null;
      Helpers.showDebugLog('Error fetching latest sermon: $e');
    } finally {
      isLoadingSermon.value = false;
    }
  }

  Future<void> refreshHome() async {
    await fetchLatestSermon();
    await fetchLatestEvents();
    await fetchContactAndMission();
    await fetchLiveStatus();
    await fetchVerseOfTheDay();
    now.value = DateTime.now();
    await fetchDevotionalSummary();
  }

  void toggleExpanded(int index) {
    if (expandedIndex.value == index) {
      expandedIndex.value = -1;
    } else {
      expandedIndex.value = index;
    }
  }

  void incrementDevotionalProgress() {
    if (devotionalProgress.value < 7) {
      devotionalProgress.value++;
      StorageService.setInt('devotionalProgress', devotionalProgress.value);
    }
  }

}
