import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../config/routes/app_pages.dart';
import 'package:handy/config/themes/app_theme.dart';
import '../../../core/services/church_service.dart';
import '../controllers/devotionals_controller.dart';
import '../../../core/widgets/shimmers/shimmer_helper.dart';

class DevotionalsView extends GetView<DevotionalsController> {
  const DevotionalsView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        scrolledUnderElevation: 0,
        elevation: 0,
        backgroundColor: Colors.transparent,
        systemOverlayStyle: SystemUiOverlayStyle.light,
        toolbarHeight: 110.h,
        leading: IconButton(
          icon: Icon(Icons.arrow_back, color: AppTheme.white, size: 24.w),
          onPressed: () => Get.back(),
        ),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [
                AppTheme.primaryLighter, // Lighter blue
                AppTheme.primaryDarker, // Darker blue
              ],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Text(
              'Devotionals',
              style: TextStyle(
                color: AppTheme.white,
                fontSize: 32.sp,
                fontWeight: FontWeight.bold,
                letterSpacing: -0.5,
              ),
            ),
            SizedBox(height: 4.h),
            Text(
              Get.isRegistered<ChurchService>()
                  ? Get.find<ChurchService>().activeChurchName
                  : 'Church Assembly',
              style: TextStyle(
                color: AppTheme.warningColor,
                fontSize: 14.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
        titleSpacing: 0,
      ),
      body: SafeArea(
        child: Column(
          children: [
            // Top banner: opens today's devotional
            GestureDetector(
              onTap: () async {
                await Get.toNamed(AppRoutes.DEVOTIONALS_DETAILS);
                controller.fetchDevotionals(isRefresh: true);
              },
              child: Container(
                margin: EdgeInsets.only(
                  left: 20.w,
                  right: 20.w,
                  top: 24.h,
                  bottom: 16.h,
                ),
                padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 16.h),
                decoration: BoxDecoration(
                  color: AppTheme.containerColor,
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(
                    color: AppTheme.warningColor.withValues(alpha: 0.3),
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.wb_sunny,
                      color: AppTheme.warningColor,
                      size: 24.w,
                    ),
                    SizedBox(width: 16.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Read today\'s devotional and start your day with God',
                            style: TextStyle(
                              color: AppTheme.accentBlue,
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          SizedBox(height: 4.h),
                          Text(
                            'Missed a day? Previous devotionals are below.',
                            style: TextStyle(
                              color: AppTheme.mutedTextColor,
                              fontSize: 12.sp,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right, color: AppTheme.warningColor, size: 22.w),
                  ],
                ),
              ),
            ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: controller.refreshData,
                color: AppTheme.primaryColor,
                child: Obx(() {
                  if (controller.isLoading.value &&
                      controller.feed.isEmpty) {
                    return ListView.builder(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 0),
                      itemCount: 4,
                      itemBuilder: (context, index) {
                        return Container(
                          margin: EdgeInsets.only(bottom: 16.h),
                          padding: EdgeInsets.all(20.w),
                          decoration: BoxDecoration(
                            color: AppTheme.containerColor,
                            borderRadius: BorderRadius.circular(16.r),
                            border: Border.all(color: AppTheme.secondaryColor),
                          ),
                          child: ShimmerHelper(
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: [
                                SizedBox(
                                  width: 80.w,
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.end,
                                    children: [
                                      ShimmerContainer(width: 40.w, height: 10.h),
                                      SizedBox(height: 4.h),
                                      ShimmerContainer(width: 60.w, height: 10.h),
                                    ],
                                  ),
                                ),
                                SizedBox(width: 16.w),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      ShimmerContainer(width: double.infinity, height: 12.h),
                                      SizedBox(height: 4.h),
                                      ShimmerContainer(width: 100.w, height: 12.h),
                                      SizedBox(height: 8.h),
                                      ShimmerContainer(width: double.infinity, height: 12.h),
                                      SizedBox(height: 4.h),
                                      ShimmerContainer(width: 150.w, height: 12.h),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    );
                  }

                  if (controller.feed.isEmpty) {
                    return ListView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      children: [
                        SizedBox(height: 80.h),
                        Icon(Icons.menu_book_rounded, color: AppTheme.mutedTextColor, size: 48.w),
                        SizedBox(height: 12.h),
                        Center(
                          child: Text(
                            'No devotionals yet',
                            style: TextStyle(
                              color: AppTheme.white,
                              fontSize: 16.sp,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        SizedBox(height: 6.h),
                        Padding(
                          padding: EdgeInsets.symmetric(horizontal: 40.w),
                          child: Text(
                            'Your church\'s daily devotionals will appear here, and you can read any you missed.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: AppTheme.mutedTextColor,
                              fontSize: 13.sp,
                            ),
                          ),
                        ),
                      ],
                    );
                  }

                  return ListView.builder(
                    controller: controller.scrollController,
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.symmetric(
                      horizontal: 20.w,
                      vertical: 0,
                    ),
                    itemCount: controller.feed.length + 1,
                    itemBuilder: (context, index) {
                      if (index == controller.feed.length) {
                        return Obx(() {
                          if (controller.isLoadMore.value) {
                            return Padding(
                              padding: EdgeInsets.symmetric(vertical: 20.h),
                              child: const Center(
                                child: CircularProgressIndicator(
                                  color: AppTheme.primaryColor,
                                ),
                              ),
                            );
                          }
                          return const SizedBox.shrink();
                        });
                      }

                      final entry = controller.feed[index];
                      if (entry.verse != null) {
                        return _VerseCard(
                          item: entry.verse!,
                          onTap: () => controller.openVerse(entry.verse!),
                        );
                      }
                      final item = entry.devotional!;
                      final isSelected = item.isRead ?? false;

                      return GestureDetector(
                        onTap: () async {
                          await Get.toNamed(
                            AppRoutes.DEVOTIONALS_DETAILS,
                            arguments: item.id,
                          );
                          // Show the new read state
                          controller.fetchDevotionals(isRefresh: true);
                        },
                        child: Container(
                          margin: EdgeInsets.only(bottom: 16.h),
                          padding: EdgeInsets.all(20.w),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppTheme.accentBlue
                                : AppTheme.containerColor,
                            borderRadius: BorderRadius.circular(16.r),
                            border: isSelected
                                ? null
                                : Border.all(color: AppTheme.secondaryColor),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.center,
                            children: [
                              SizedBox(
                                width: 80.w,
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    Text(
                                      item.dayLabel ?? '',
                                      style: TextStyle(
                                        color: isSelected
                                            ? AppTheme.warningColor
                                            : AppTheme.mutedTextColor,
                                        fontSize: 10.sp,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                    SizedBox(height: 4.h),
                                    Text(
                                      item.date ?? '',
                                      textAlign: TextAlign.right,
                                      style: TextStyle(
                                        color: isSelected
                                            ? AppTheme.white
                                            : AppTheme.mutedTextColor,
                                        fontSize: 10.sp,
                                      ),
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
                                      item.title ?? '',
                                      style: TextStyle(
                                        color: AppTheme.white,
                                        fontSize: 12.sp,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                    SizedBox(height: 4.h),
                                    Text(
                                      item.scriptureRef ?? '',
                                      style: TextStyle(
                                        color: isSelected
                                            ? AppTheme.warningColor
                                            : AppTheme.accentBlue,
                                        fontSize: 12.sp,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                    SizedBox(height: 8.h),
                                    Text(
                                      item.reflectionPreview ?? '',
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: isSelected
                                            ? AppTheme.white.withValues(
                                                alpha: 0.8,
                                              )
                                            : AppTheme.mutedTextColor,
                                        fontSize: 12.sp,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(width: 8.w),
                              if (isSelected)
                                Padding(
                                  padding: EdgeInsets.only(right: 4.w),
                                  child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(Icons.check_circle_rounded, color: AppTheme.warningColor, size: 18.w),
                                      Text(
                                        'Read',
                                        style: TextStyle(color: AppTheme.white, fontSize: 10.sp),
                                      ),
                                    ],
                                  ),
                                ),
                              Icon(
                                Icons.chevron_right,
                                color: isSelected
                                    ? AppTheme.white.withValues(alpha: 0.8)
                                    : AppTheme.mutedTextColor,
                                size: 20.w,
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  );
                }),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A day's verse of the day in the list (the one the home screen showed).
class _VerseCard extends StatelessWidget {
  final VerseHistoryItem item;
  final VoidCallback onTap;

  const _VerseCard({required this.item, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final read = item.isRead;
    final verse = item.verse;
    final label = verse.versionLabel != null
        ? '${verse.reference} (${verse.versionLabel})'
        : verse.reference;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: EdgeInsets.only(bottom: 16.h),
        padding: EdgeInsets.all(20.w),
        decoration: BoxDecoration(
          color: read ? AppTheme.accentBlue : AppTheme.containerColor,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(
            color: read
                ? AppTheme.accentBlue
                : AppTheme.warningColor.withValues(alpha: 0.35),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            SizedBox(
              width: 80.w,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    item.dayLabel,
                    style: TextStyle(
                      color: read ? AppTheme.warningColor : AppTheme.mutedTextColor,
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    item.dateLabel,
                    textAlign: TextAlign.right,
                    style: TextStyle(
                      color: read ? AppTheme.white : AppTheme.mutedTextColor,
                      fontSize: 10.sp,
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(width: 16.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.auto_stories_rounded, color: AppTheme.warningColor, size: 14.w),
                      SizedBox(width: 6.w),
                      Text(
                        'Verse of the day',
                        style: TextStyle(
                          color: AppTheme.white,
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    label,
                    style: TextStyle(
                      color: read ? AppTheme.warningColor : AppTheme.accentBlue,
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  SizedBox(height: 8.h),
                  Text(
                    '"${verse.text}"',
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: read
                          ? AppTheme.white.withValues(alpha: 0.8)
                          : AppTheme.mutedTextColor,
                      fontSize: 12.sp,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(width: 8.w),
            if (read)
              Padding(
                padding: EdgeInsets.only(right: 4.w),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.check_circle_rounded, color: AppTheme.warningColor, size: 18.w),
                    Text(
                      'Read',
                      style: TextStyle(color: AppTheme.white, fontSize: 10.sp),
                    ),
                  ],
                ),
              ),
            Icon(
              Icons.chevron_right,
              color: read ? AppTheme.white.withValues(alpha: 0.8) : AppTheme.mutedTextColor,
              size: 20.w,
            ),
          ],
        ),
      ),
    );
  }
}
