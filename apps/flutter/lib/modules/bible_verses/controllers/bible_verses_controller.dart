import 'package:flutter/widgets.dart';
import 'package:get/get.dart';
import 'package:handy/core/services/api_client.dart';
import 'package:handy/core/utils/helpers.dart';
import '../../../data/models/bible_model.dart';
import 'package:handy/config/constants/api_constants.dart';

class BibleVersesController extends GetxController {
  final ApiClient apiClient = Get.find<ApiClient>();

  final bookId = ''.obs;
  final bookName = ''.obs;
  final versionId = 1.obs;
  final chapter = 1.obs;
  final maxChapters = 50.obs; // Hardcoded dummy for next/prev logic limit

  /// Verses to highlight (e.g. the verse of the day); 0 = none.
  final highlightStart = 0.obs;
  final highlightEnd = 0.obs;
  int _highlightChapter = 0;

  /// Attached to the first highlighted verse so it can be scrolled into view.
  final highlightKey = GlobalKey();

  bool isHighlighted(String? verseNumber) {
    if (highlightStart.value == 0 || chapter.value != _highlightChapter) return false;
    final n = int.tryParse((verseNumber ?? '').split(RegExp(r'[^0-9]')).first);
    return n != null && n >= highlightStart.value && n <= highlightEnd.value;
  }

  final isLoading = false.obs;
  final verses = <BibleVerseModel>[].obs;

  @override
  void onInit() {
    super.onInit();
    final args = Get.arguments;
    if (args != null && args is Map<String, dynamic>) {
      bookId.value = args['bookId'] ?? '';
      bookName.value = args['book'] ?? 'Genesis';
      versionId.value = args['versionId'] ?? 1;
      
      final ch = args['chapter'];
      if (ch != null) {
        chapter.value = int.tryParse(ch.toString()) ?? 1;
      }
      
      final hs = int.tryParse('${args['highlightStart'] ?? ''}');
      if (hs != null && hs > 0) {
        highlightStart.value = hs;
        highlightEnd.value = int.tryParse('${args['highlightEnd'] ?? ''}') ?? hs;
        _highlightChapter = chapter.value;
      }

      final max = args['maxChapters'];
      if (max != null) {
        maxChapters.value = int.tryParse(max.toString()) ?? 50;
      }
    }
    
    if (bookId.value.isNotEmpty) {
      fetchVerses();
    }
  }

  Future<void> refreshData() async {
    if (bookId.value.isNotEmpty) {
      await fetchVerses();
    }
  }

  Future<void> fetchVerses() async {
    isLoading.value = true;
    try {
      final response = await apiClient.getData(ApiConstants.bibleVerses(bookId.value, chapter.value, versionId.value));
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data['data'] != null && response.data['data']['verses'] != null) {
          final List listData = response.data['data']['verses'];
          verses.assignAll(listData.map((e) => BibleVerseModel.fromJson(e)).toList());
          _scrollToHighlight();
        }
      } else {
        final message = response.data?['message'] ?? 'Something went wrong';
        Helpers.showCustomSnackBar(message);
      }
    } catch (e) {
      Helpers.showCustomSnackBar(
        e.toString(),
      );
    } finally {
      isLoading.value = false;
    }
  }

  void _scrollToHighlight() {
    if (highlightStart.value == 0 || chapter.value != _highlightChapter) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = highlightKey.currentContext;
      if (ctx != null) {
        Scrollable.ensureVisible(ctx, alignment: 0.25, duration: const Duration(milliseconds: 400));
      }
    });
  }

  void nextChapter() {
    if (chapter.value < maxChapters.value) {
      chapter.value++;
      fetchVerses();
    }
  }

  void previousChapter() {
    if (chapter.value > 1) {
      chapter.value--;
      fetchVerses();
    }
  }
}
