import 'package:add_2_calendar/add_2_calendar.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:handy/config/constants/api_constants.dart';
import 'package:handy/data/models/events_model.dart';
import 'package:handy/data/models/home_model.dart';
import '../../../config/constants/image_paths.dart';
import '../../../config/routes/app_pages.dart';
import '../../../core/services/auth_service.dart';
import '../../../core/services/church_service.dart';
import '../../../core/services/storage_service.dart';
import '../../../core/utils/helpers.dart';
import '../../../core/widgets/shimmers/event_card_shimmer.dart';
import '../../../core/widgets/shimmers/sermon_card_shimmer.dart';
import '../../bottom_nab_bar/controllers/bottom_nab_bar.dart';
import '../../church_picker/views/church_picker_view.dart';
import '../controllers/home_controller.dart';
import 'verse_of_the_day.dart';

/// Colours of the home screen, for light and dark mode.
class HomePalette {
  final bool dark;
  const HomePalette(this.dark);

  static HomePalette of(BuildContext context) =>
      HomePalette(Theme.of(context).brightness == Brightness.dark);

  static const navy = Color(0xFF0B1150);
  static const yellow = Color(0xFFF5C518);
  static const blueTop = Color(0xFF2343B8);
  static const blueBottom = Color(0xFF14257E);
  static const redTop = Color(0xFFD7322E);
  static const redBottom = Color(0xFF981B1E);

  Color get background => dark ? const Color(0xFF060A2C) : const Color(0xFFF2F3F9);
  Color get card => dark ? const Color(0xFF111A4B) : Colors.white;
  Color get border => dark ? const Color(0xFF243071) : const Color(0xFFE4E6F0);
  Color get text => dark ? Colors.white : const Color(0xFF0E1330);
  Color get muted => dark ? const Color(0xFFA9B1D8) : const Color(0xFF5E6583);
  Color get link => dark ? const Color(0xFFB9C3FF) : const Color(0xFF2A3C9E);
  Color get gold => dark ? yellow : const Color(0xFF8A6A00);
  Color get verse => dark ? Colors.white : const Color(0xFF141B5C);
  Color get iconBg => dark ? const Color(0xFF1D2864) : const Color(0xFFE7EAFA);
  Color get iconFg => dark ? const Color(0xFFB9C3FF) : const Color(0xFF1E2A78);
  Color get giveBg => dark ? const Color(0xFF3B3212) : const Color(0xFFFFF2C2);
  Color get giveFg => dark ? yellow : const Color(0xFF8A6A00);
  Color get dateBadge => dark ? const Color(0xFF0A1046) : navy;
  List<BoxShadow> get shadow => dark
      ? const []
      : [
          BoxShadow(
            color: const Color(0xFF1E2A78).withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ];
}

TextStyle _serif({double? size, Color? color, FontStyle? style, FontWeight weight = FontWeight.w600, double? height}) =>
    GoogleFonts.cormorantGaramond(
      fontSize: size,
      color: color,
      fontStyle: style,
      fontWeight: weight,
      height: height,
    );

TextStyle _sans({double? size, Color? color, FontWeight weight = FontWeight.w500, double? height}) =>
    GoogleFonts.manrope(fontSize: size, color: color, fontWeight: weight, height: height);

/// "10:00am" style time.
String _clock(DateTime t) => DateFormat('h:mma').format(t).toLowerCase();

class HomeView extends GetView<HomeController> {
  const HomeView({super.key});

  BottomNavBarController get _nav => Get.find<BottomNavBarController>();

  @override
  Widget build(BuildContext context) {
    final p = HomePalette.of(context);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: p.background,
        body: RefreshIndicator(
          onRefresh: controller.refreshHome,
          color: HomePalette.navy,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildHeaderAndService(context, p),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 20.w),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SizedBox(height: 18.h),
                      _buildVerseCard(p),
                      SizedBox(height: 28.h),
                      _sectionTitle(p, 'Quick access'),
                      SizedBox(height: 14.h),
                      _buildQuickAccess(p),
                      SizedBox(height: 28.h),
                      _sectionTitle(p, 'Latest sermon', action: 'See all', onTap: () => _nav.changeTab(1)),
                      SizedBox(height: 14.h),
                      _buildLatestSermon(p),
                      SizedBox(height: 28.h),
                      _sectionTitle(p, 'Coming up', action: 'All events', onTap: () => _nav.changeTab(3)),
                      SizedBox(height: 14.h),
                      _buildEvents(p),
                      SizedBox(height: 32.h),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------- header

  /// Navy header with greeting; the service card overlaps its bottom edge.
  Widget _buildHeaderAndService(BuildContext context, HomePalette p) {
    return Stack(
      children: [
        // Navy background: covers everything except the lower part of the card.
        Positioned.fill(
          child: Column(
            children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.vertical(bottom: Radius.circular(36.r)),
                  child: Stack(
                    children: [
                      Container(color: HomePalette.navy),
                      Positioned(
                        top: -90.w,
                        right: -130.w,
                        child: Container(
                          width: 320.w,
                          height: 320.w,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white.withValues(alpha: 0.07),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(height: 150.h),
            ],
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(20.w, MediaQuery.of(context).padding.top + 16.h, 20.w, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildTopBar(context),
              SizedBox(height: 26.h),
              _buildGreeting(),
              SizedBox(height: 22.h),
              _buildServiceCard(p),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildTopBar(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Obx(() {
            final church = Get.find<ChurchService>().activeChurch;
            final name = church?.name ?? 'PIWC Stoneyburn';
            final logoUrl = church?.logoUrl;
            // Tapping the church opens the church picker; the swap badge and
            // the arrow show that the church can be changed.
            return Semantics(
              button: true,
              label: 'Change church, current church $name',
              excludeSemantics: true,
              child: Align(
                alignment: Alignment.centerLeft,
                child: Material(
                  color: Colors.white.withValues(alpha: 0.06),
                  shape: StadiumBorder(side: BorderSide(color: Colors.white.withValues(alpha: 0.14))),
                  child: InkWell(
                    onTap: () => ChurchPickerView.showModal(context),
                    customBorder: const StadiumBorder(),
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(4.w, 4.w, 12.w, 4.w),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Stack(
                            clipBehavior: Clip.none,
                            children: [
                              Container(
                                width: 44.w,
                                height: 44.w,
                                padding: EdgeInsets.all(2.w),
                                decoration: const BoxDecoration(shape: BoxShape.circle, color: Colors.white),
                                child: ClipOval(
                                  child: (logoUrl != null && logoUrl.isNotEmpty)
                                      ? CachedNetworkImage(
                                          imageUrl: logoUrl,
                                          fit: BoxFit.cover,
                                          errorWidget: (_, __, ___) => Image.asset(ImagePaths.appLogo, fit: BoxFit.cover),
                                        )
                                      : Image.asset(ImagePaths.appLogo, fit: BoxFit.cover),
                                ),
                              ),
                              Positioned(
                                right: -3.w,
                                bottom: -3.w,
                                child: Container(
                                  width: 20.w,
                                  height: 20.w,
                                  decoration: BoxDecoration(
                                    color: HomePalette.yellow,
                                    shape: BoxShape.circle,
                                    border: Border.all(color: HomePalette.navy, width: 2),
                                  ),
                                  child: Icon(Icons.swap_horiz_rounded, size: 12.w, color: HomePalette.navy),
                                ),
                              ),
                            ],
                          ),
                          SizedBox(width: 12.w),
                          Flexible(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Flexible(
                                      child: Text(
                                        name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: _sans(size: 16.sp, color: Colors.white, weight: FontWeight.w700),
                                      ),
                                    ),
                                    SizedBox(width: 2.w),
                                    Icon(Icons.keyboard_arrow_down_rounded, size: 20.w, color: HomePalette.yellow),
                                  ],
                                ),
                                Text(
                                  'The Church of Pentecost UK',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: _sans(size: 12.sp, color: Colors.white.withValues(alpha: 0.75)),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          }),
        ),
        SizedBox(width: 12.w),
        Semantics(
          button: true,
          label: 'Notifications',
          child: InkWell(
            onTap: () => Get.toNamed(AppRoutes.NOTIFICATION),
            customBorder: const CircleBorder(),
            child: Container(
              width: 46.w,
              height: 46.w,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withValues(alpha: 0.10),
                border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
              ),
              child: Icon(Icons.notifications_none_rounded, color: Colors.white, size: 22.w),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildGreeting() {
    return Obx(() {
      final n = controller.now.value;
      final auth = Get.find<AuthService>();
      final fullName = auth.currentUser.value?.name?.trim() ?? '';
      final firstName = fullName.isEmpty ? 'Beloved' : fullName.split(RegExp(r'\s+')).first;
      final greeting = n.hour < 12
          ? 'Good morning,'
          : n.hour < 17
              ? 'Good afternoon,'
              : 'Good evening,';

      // The greeting shrinks to fit next to the ring ("Good afternoon," is
      // the longest), so the two never overlap.
      return Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  DateFormat('EEEE d MMMM').format(n),
                  style: _sans(size: 14.sp, color: Colors.white.withValues(alpha: 0.75), weight: FontWeight.w400),
                ),
                SizedBox(height: 4.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    greeting,
                    maxLines: 1,
                    style: _serif(size: 38.sp, color: Colors.white, height: 1.1),
                  ),
                ),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    firstName,
                    maxLines: 1,
                    style: _serif(size: 38.sp, color: HomePalette.yellow, style: FontStyle.italic, height: 1.15),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: 16.w),
          Padding(
            padding: EdgeInsets.only(top: 18.h),
            child: _buildWeekRing(),
          ),
        ],
      );
    });
  }

  /// Days this week the member read the verse of the day or a devotional,
  /// as a ring ("3/7 this week").
  Widget _buildWeekRing() {
    return Semantics(
      button: true,
      label: 'Days read this week',
      child: GestureDetector(
        onTap: () => Get.toNamed(AppRoutes.DEVOTIONALS),
        child: Obx(() {
          final progress = controller.devotionalProgress.value.clamp(0, 7);
          return Container(
            width: 74.w,
            height: 74.w,
            // Dark fill so the ring stands out over the light header circle
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: HomePalette.navy.withValues(alpha: 0.7),
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                Positioned.fill(
                  child: Padding(
                    padding: EdgeInsets.all(3.w),
                    child: CircularProgressIndicator(
                      value: progress / 7,
                      strokeWidth: 6.w,
                      strokeCap: StrokeCap.round,
                      backgroundColor: Colors.white.withValues(alpha: 0.18),
                      valueColor: const AlwaysStoppedAnimation(HomePalette.yellow),
                    ),
                  ),
                ),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('$progress/7', style: _sans(size: 17.sp, color: Colors.white, weight: FontWeight.w800, height: 1.1)),
                    Text('this week', style: _sans(size: 9.sp, color: Colors.white.withValues(alpha: 0.8))),
                  ],
                ),
              ],
            ),
          );
        }),
      ),
    );
  }

  // ---------------------------------------------------------- service card

  Widget _buildServiceCard(HomePalette p) {
    return Obx(() {
      final live = controller.isServiceLive;
      final start = controller.nextServiceStart;
      final end = controller.nextServiceEnd;
      final address = controller.contactMission.value?.address?.trim() ?? '';
      final n = controller.now.value;

      return Container(
        width: double.infinity,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(28.r),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: live
                ? const [HomePalette.redTop, HomePalette.redBottom]
                : const [HomePalette.blueTop, HomePalette.blueBottom],
          ),
          boxShadow: [
            BoxShadow(
              color: (live ? HomePalette.redBottom : HomePalette.blueBottom).withValues(alpha: 0.35),
              blurRadius: 24,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(28.r),
          child: Stack(
            children: [
              if (live)
                Positioned(
                  right: -70.w,
                  bottom: -90.w,
                  child: Container(
                    width: 240.w,
                    height: 240.w,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: const Color(0xFFFF7A2F).withValues(alpha: 0.25),
                    ),
                  ),
                ),
              Padding(
                padding: EdgeInsets.all(22.w),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        live ? _livePill() : _pill(_dayLabel(start, n)),
                        const Spacer(),
                        Flexible(
                          child: Text(
                            live
                                ? (start != null && !n.isBefore(start) ? 'Started ${_clock(start)}' : 'Streaming now')
                                : (start != null ? 'Starts in ${_countdown(start, n)}' : ''),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: _sans(size: 13.sp, color: Colors.white.withValues(alpha: 0.85)),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 16.h),
                    Text(
                      'Sunday Worship Service',
                      style: _serif(size: 31.sp, color: Colors.white, height: 1.1),
                    ),
                    SizedBox(height: 6.h),
                    Text(
                      live
                          ? 'Join us online, or come and worship with us in person'
                          : [
                              if (start != null && end != null) '${_clock(start)} to ${_clock(end)}',
                              if (address.isNotEmpty) address,
                            ].join(', '),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: _sans(size: 14.sp, color: Colors.white.withValues(alpha: 0.85), weight: FontWeight.w400),
                    ),
                    SizedBox(height: 18.h),
                    Row(
                      children: live
                          ? [
                              Expanded(
                                child: _cardButton(
                                  label: 'Watch Live',
                                  icon: Icons.play_arrow_rounded,
                                  background: Colors.white,
                                  foreground: HomePalette.redBottom,
                                  onTap: () => Get.toNamed(AppRoutes.WATCH_LIVE),
                                ),
                              ),
                              if (address.isNotEmpty) ...[
                                SizedBox(width: 12.w),
                                Expanded(
                                  child: _cardButton(
                                    label: 'Directions',
                                    background: HomePalette.yellow,
                                    foreground: HomePalette.navy,
                                    onTap: () => _openDirections(address),
                                  ),
                                ),
                              ],
                            ]
                          : [
                              if (start != null && end != null)
                                Expanded(
                                  child: _cardButton(
                                    label: 'Add to calendar',
                                    background: HomePalette.yellow,
                                    foreground: HomePalette.navy,
                                    onTap: () => _addToCalendar(start, end, address),
                                  ),
                                ),
                              if (start != null && end != null && address.isNotEmpty) SizedBox(width: 12.w),
                              if (address.isNotEmpty)
                                Expanded(
                                  child: _cardButton(
                                    label: 'Directions',
                                    background: Colors.white.withValues(alpha: 0.10),
                                    foreground: Colors.white,
                                    borderColor: Colors.white.withValues(alpha: 0.30),
                                    onTap: () => _openDirections(address),
                                  ),
                                ),
                            ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    });
  }

  String _dayLabel(DateTime? start, DateTime n) {
    if (start == null) return 'Every Sunday';
    final today = DateTime(n.year, n.month, n.day);
    final days = DateTime(start.year, start.month, start.day).difference(today).inDays;
    if (days == 0) return 'Today';
    if (days == 1) return 'Tomorrow';
    return 'This Sunday';
  }

  String _countdown(DateTime start, DateTime n) {
    final d = start.difference(n);
    if (d.inMinutes < 1) return 'less than a minute';
    if (d.inDays >= 1) return '${d.inDays}d ${d.inHours % 24}h';
    if (d.inHours >= 1) return '${d.inHours}h ${d.inMinutes % 60}m';
    return '${d.inMinutes}m';
  }

  Widget _pill(String label) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
      decoration: BoxDecoration(color: HomePalette.yellow, borderRadius: BorderRadius.circular(20.r)),
      child: Text(label, style: _sans(size: 13.sp, color: HomePalette.navy, weight: FontWeight.w700)),
    );
  }

  Widget _livePill() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20.r)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 8.w,
            height: 8.w,
            decoration: const BoxDecoration(color: HomePalette.redTop, shape: BoxShape.circle),
          ),
          SizedBox(width: 6.w),
          Text('Live now', style: _sans(size: 13.sp, color: HomePalette.redBottom, weight: FontWeight.w700)),
        ],
      ),
    );
  }

  Widget _cardButton({
    required String label,
    required Color background,
    required Color foreground,
    required VoidCallback onTap,
    IconData? icon,
    Color? borderColor,
  }) {
    return Material(
      color: background,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14.r),
        side: borderColor != null ? BorderSide(color: borderColor) : BorderSide.none,
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14.r),
        child: SizedBox(
          height: 52.h,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                Icon(icon, color: foreground, size: 22.w),
                SizedBox(width: 6.w),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: _sans(size: 15.sp, color: foreground, weight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openDirections(String address) async {
    final uri = Uri.https('www.google.com', '/maps/search/', {'api': '1', 'query': address});
    try {
      if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
        Helpers.showError('Could not open maps');
      }
    } catch (_) {
      Helpers.showError('Could not open maps');
    }
  }

  void _addToCalendar(DateTime start, DateTime end, String address) {
    try {
      final church = Get.find<ChurchService>().activeChurch?.name ?? 'PIWC Stoneyburn';
      Add2Calendar.addEvent2Cal(Event(
        title: 'Sunday Worship Service',
        description: church,
        location: address,
        startDate: start,
        endDate: end,
      ));
    } catch (e) {
      Helpers.showDebugLog('Error adding to calendar: $e');
      Helpers.showError('Failed to add to calendar');
    }
  }

  // ------------------------------------------------------------ verse card

  Widget _buildVerseCard(HomePalette p) {
    return Obx(() {
      final verse = controller.verseOfTheDay.value;
      return Material(
        color: p.card,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24.r),
          side: BorderSide(color: p.border),
        ),
        child: InkWell(
          onTap: () => _openVerse(verse),
          borderRadius: BorderRadius.circular(24.r),
          child: Container(
            width: double.infinity,
            padding: EdgeInsets.fromLTRB(22.w, 14.w, 10.w, 16.w),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(24.r), boxShadow: p.shadow),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text('Verse of the day', style: _sans(size: 13.sp, color: p.gold, weight: FontWeight.w600)),
                    ),
                    IconButton(
                      onPressed: () => _shareVerse(verse),
                      tooltip: 'Share verse',
                      visualDensity: VisualDensity.compact,
                      icon: Icon(Icons.ios_share_rounded, size: 20.w, color: p.muted),
                    ),
                  ],
                ),
                Padding(
                  padding: EdgeInsets.only(right: 12.w),
                  child: Text(
                    verse.text,
                    style: _serif(size: 25.sp, color: p.verse, style: FontStyle.italic, weight: FontWeight.w500, height: 1.3),
                  ),
                ),
                SizedBox(height: 12.h),
                Padding(
                  padding: EdgeInsets.only(right: 12.w),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          verse.versionLabel != null ? '${verse.reference} · ${verse.versionLabel}' : verse.reference,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: _sans(size: 14.sp, color: p.muted, weight: FontWeight.w600),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        verse.fromDevotional && !verse.hasChapter ? 'Read devotional' : 'Read chapter',
                        style: _sans(size: 14.sp, color: p.link, weight: FontWeight.w700),
                      ),
                      Icon(Icons.chevron_right_rounded, size: 18.w, color: p.link),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    });
  }

  /// Counts today as read, then opens the verse's chapter in the app's Bible
  /// (scrolled to the verse), or the devotional it comes from.
  Future<void> _openVerse(DailyVerse verse) async {
    controller.markVerseOfTheDayRead(); // updates the week ring

    if (verse.fromDevotional && !verse.hasChapter) {
      await Get.toNamed(AppRoutes.DEVOTIONALS_DETAILS, arguments: verse.devotionalId);
      controller.fetchDevotionalSummary();
      return;
    }

    // Same version as the text shown; for the built-in verse, the member's
    // last chosen version, else the Bible screen picks one.
    var versionId = verse.versionId;
    if (versionId == null) {
      final saved = await StorageService.getInt(HomeController.bibleVersionKey);
      if (saved > 0) versionId = saved;
    }
    if (versionId == null || !verse.hasChapter) {
      Get.toNamed(AppRoutes.BIBLE);
      return;
    }
    Get.toNamed(AppRoutes.BIBLE_VERSES, arguments: {
      'bookId': verse.bookId,
      'book': verse.book,
      'chapter': verse.chapter,
      'versionId': versionId,
      if (verse.chaptersCount != null) 'maxChapters': verse.chaptersCount,
      'highlightStart': verse.verseStart,
      'highlightEnd': verse.verseEnd,
    });
  }

  void _shareVerse(DailyVerse verse) {
    final church = Get.find<ChurchService>().activeChurch?.name ?? 'PIWC Stoneyburn';
    // ignore: deprecated_member_use
    Share.share('${verse.shareText}\n\nVerse of the day from the $church app', subject: verse.reference);
  }

  // ---------------------------------------------------------- quick access

  Widget _buildQuickAccess(HomePalette p) {
    // Coloured gradient tiles with white icons, two rows of four
    final List<(IconData, String, List<Color>, VoidCallback)> items = [
      (Icons.video_library_rounded, 'Sermons', const [Color(0xFF4C6FFF), Color(0xFF2F54EB)], () => _nav.changeTab(1)),
      (Icons.favorite_rounded, 'Give', const [Color(0xFFFF6B6B), Color(0xFFFF4757)], () => _nav.changeTab(2)),
      (Icons.volunteer_activism_rounded, 'Prayer Request', const [Color(0xFFC77DFF), Color(0xFF9D4EDD)], () => Get.toNamed(AppRoutes.PRAYER_WALL)),
      (Icons.groups_rounded, 'Community', const [Color(0xFF3AA99F), Color(0xFF00897B)], () => Get.toNamed(AppRoutes.COMMUNITY)),
      (Icons.event_rounded, 'Events', const [Color(0xFF66BB6A), Color(0xFF388E3C)], () => _nav.changeTab(3)),
      (Icons.menu_book_rounded, 'Devotionals', const [Color(0xFFFFA000), Color(0xFFF57C00)], () => Get.toNamed(AppRoutes.DEVOTIONALS)),
      (Icons.book_rounded, 'Bible Devotional', const [Color(0xFF26A69A), Color(0xFF00796B)], () => Get.toNamed(AppRoutes.BIBLE)),
      (Icons.videocam_rounded, 'Watch Live', const [Color(0xFFFF7043), Color(0xFFE64A19)], () => Get.toNamed(AppRoutes.WATCH_LIVE)),
    ];

    Widget tile((IconData, String, List<Color>, VoidCallback) item) {
      return Semantics(
        button: true,
        label: item.$2,
        child: InkWell(
          onTap: item.$4,
          borderRadius: BorderRadius.circular(16.r),
          child: Padding(
            padding: EdgeInsets.symmetric(vertical: 4.h),
            child: Column(
              children: [
                Container(
                  width: 62.w,
                  height: 62.w,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(20.r),
                    gradient: LinearGradient(
                      colors: item.$3,
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: item.$3.last.withValues(alpha: 0.28),
                        blurRadius: 12,
                        offset: const Offset(0, 5),
                      ),
                    ],
                  ),
                  child: Icon(item.$1, size: 28.w, color: Colors.white),
                ),
                SizedBox(height: 8.h),
                // Two-word labels wrap onto a second line
                SizedBox(
                  height: 30.h,
                  child: Text(
                    item.$2,
                    maxLines: 2,
                    textAlign: TextAlign.center,
                    overflow: TextOverflow.ellipsis,
                    style: _sans(size: 12.sp, color: p.text, weight: FontWeight.w600, height: 1.2),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    Widget row(int from) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (var i = from; i < from + 4; i++) Expanded(child: tile(items[i])),
        ],
      );
    }

    return Column(
      children: [
        row(0),
        SizedBox(height: 14.h),
        row(4),
      ],
    );
  }

  // --------------------------------------------------------------- sections

  Widget _sectionTitle(HomePalette p, String title, {String? action, VoidCallback? onTap}) {
    return Row(
      children: [
        Expanded(child: Text(title, style: _sans(size: 20.sp, color: p.text, weight: FontWeight.w700))),
        if (action != null)
          InkWell(
            onTap: onTap,
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: 4.h),
              child: Text(action, style: _sans(size: 14.sp, color: p.link, weight: FontWeight.w700)),
            ),
          ),
      ],
    );
  }

  Widget _cardShell(HomePalette p, {required Widget child, VoidCallback? onTap}) {
    return Material(
      color: p.card,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22.r), side: BorderSide(color: p.border)),
      child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(22.r), child: child),
    );
  }

  Widget _emptyText(HomePalette p, String text) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 16.h),
      child: Center(child: Text(text, style: _sans(size: 14.sp, color: p.muted))),
    );
  }

  Widget _buildLatestSermon(HomePalette p) {
    return Obx(() {
      final sermon = controller.latestSermon.value;
      if (controller.isLoadingSermon.value && sermon == null) return const SermonCardShimmer();
      if (sermon == null) return _emptyText(p, 'No sermons yet');
      return _sermonCard(p, sermon);
    });
  }

  Widget _sermonCard(HomePalette p, LatestSermonModel s) {
    final thumb = (s.thumbnailUrl != null && s.thumbnailUrl!.isNotEmpty)
        ? (s.thumbnailUrl!.startsWith('http') ? s.thumbnailUrl! : '${ApiConstants.hostUrl}${s.thumbnailUrl}')
        : null;
    return _cardShell(
      p,
      onTap: () => Get.toNamed(AppRoutes.SERMON_DETAILS, arguments: s.id),
      child: Padding(
        padding: EdgeInsets.all(14.w),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(16.r),
              child: SizedBox(
                width: 104.w,
                height: 104.w,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [HomePalette.blueTop, HomePalette.navy],
                        ),
                      ),
                    ),
                    if (thumb != null)
                      CachedNetworkImage(
                        imageUrl: thumb,
                        memCacheWidth: 400,
                        fit: BoxFit.cover,
                        errorWidget: (_, __, ___) => const SizedBox.shrink(),
                      ),
                    if (thumb != null) Container(color: Colors.black.withValues(alpha: 0.25)),
                    Center(
                      child: Container(
                        width: 44.w,
                        height: 44.w,
                        decoration: const BoxDecoration(color: HomePalette.yellow, shape: BoxShape.circle),
                        child: Icon(Icons.play_arrow_rounded, color: HomePalette.navy, size: 26.w),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(width: 16.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (s.series.isNotEmpty)
                    Text(
                      s.series,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: _sans(size: 13.sp, color: p.gold, weight: FontWeight.w600),
                    ),
                  SizedBox(height: 4.h),
                  Text(
                    s.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: _sans(size: 17.sp, color: p.text, weight: FontWeight.w700, height: 1.25),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    s.preacher,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: _sans(size: 14.sp, color: p.muted, weight: FontWeight.w400),
                  ),
                  if (s.duration.isNotEmpty || s.date != null) ...[
                    SizedBox(height: 4.h),
                    Text(
                      [
                        if (s.date != null) DateFormat('d MMM yyyy').format(s.date!),
                        if (s.duration.isNotEmpty) s.duration,
                      ].join(' · '),
                      style: _sans(size: 13.sp, color: p.muted, weight: FontWeight.w400),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEvents(HomePalette p) {
    return Obx(() {
      if (controller.isLoadingEvents.value && controller.latestEvents.isEmpty) {
        return Column(children: List.generate(2, (_) => const EventCardShimmer()));
      }
      if (controller.latestEvents.isEmpty) return _emptyText(p, 'No upcoming events');
      return Column(
        children: [
          for (final e in controller.latestEvents)
            Padding(padding: EdgeInsets.only(bottom: 12.h), child: _eventCard(p, e)),
        ],
      );
    });
  }

  Widget _eventCard(HomePalette p, EventModel e) {
    final date = DateTime.tryParse(e.dateISO)?.toLocal() ?? DateTime.tryParse(e.date)?.toLocal();
    final details = [_eventTime(e.time), e.location.trim(), if (e.hasOnlineLink) 'Online too'].where((s) => s.isNotEmpty).join(', ');
    return _cardShell(
      p,
      onTap: () => Get.toNamed(AppRoutes.EVENT_DETAILS, arguments: e),
      child: Padding(
        padding: EdgeInsets.all(14.w),
        child: Row(
          children: [
            Container(
              width: 60.w,
              height: 60.w,
              decoration: BoxDecoration(color: p.dateBadge, borderRadius: BorderRadius.circular(14.r)),
              child: date == null
                  ? Icon(Icons.event_rounded, color: HomePalette.yellow, size: 24.w)
                  : Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          DateFormat('EEE').format(date).toUpperCase(),
                          style: _sans(size: 11.sp, color: HomePalette.yellow, weight: FontWeight.w700),
                        ),
                        Text(
                          '${date.day}',
                          style: _sans(size: 22.sp, color: Colors.white, weight: FontWeight.w800, height: 1.1),
                        ),
                      ],
                    ),
            ),
            SizedBox(width: 16.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    e.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: _sans(size: 17.sp, color: p.text, weight: FontWeight.w700),
                  ),
                  if (details.isNotEmpty) ...[
                    SizedBox(height: 4.h),
                    Text(
                      details,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: _sans(size: 14.sp, color: p.muted, weight: FontWeight.w400),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// "19:00" -> "7:00pm"; anything else is shown as given.
  String _eventTime(String time) {
    final t = time.trim();
    try {
      return _clock(DateFormat('HH:mm').parseStrict(t));
    } catch (_) {
      return t;
    }
  }
}
