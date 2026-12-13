import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';
import 'package:intl/intl.dart';
import 'package:handy/config/routes/app_pages.dart';
import 'package:handy/config/themes/app_theme.dart';
import 'package:handy/data/models/events_model.dart';
import 'package:handy/core/utils/link_launcher.dart';

class EventCard extends StatelessWidget {
  final EventModel event;
  final VoidCallback? onTap;
  final bool isPastEvent;

  const EventCard({
    super.key,
    required this.event,
    this.onTap,
    this.isPastEvent = false,
  });

  /// The location line. When it can be shown on a map, tapping it opens Maps
  /// instead of the event details.
  Widget _buildLocationLine() {
    final canOpenMap = LinkLauncher.canShowOnMap(event.location, event.locationMapLink);
    final line = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          Icons.location_on,
          color: canOpenMap ? AppTheme.primaryColor : AppTheme.white.withValues(alpha: 0.5),
          size: 14.w,
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: Text(
            event.hasOnlineLink ? '${event.location} · Online too' : event.location,
            style: TextStyle(
              color: AppTheme.white.withValues(alpha: 0.6),
              fontSize: 13.sp,
              decoration: canOpenMap ? TextDecoration.underline : null,
              decorationColor: AppTheme.white.withValues(alpha: 0.4),
            ),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
    if (!canOpenMap) return line;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => LinkLauncher.openLocation(event.location, event.locationMapLink),
      child: Padding(padding: EdgeInsets.symmetric(vertical: 4.h), child: line),
    );
  }

  Color _getCategoryColor(String? colorHex) {
    if (colorHex == null || colorHex.isEmpty) {
      return AppTheme.primaryColor;
    }
    try {
      String hex = colorHex.toUpperCase().replaceAll("#", "");
      if (hex.length == 6) {
        hex = "FF$hex";
      }
      return Color(int.parse(hex, radix: 16));
    } catch (e) {
      return AppTheme.primaryColor;
    }
  }

  String _formatTime(String timeStr) {
    try {
      final format = DateFormat("HH:mm");
      final dateTime = format.parse(timeStr);
      return DateFormat("h:mm a").format(dateTime);
    } catch (e) {
      return timeStr;
    }
  }

  @override
  Widget build(BuildContext context) {
    final headerColor = _getCategoryColor(event.categoryColor);

    return GestureDetector(
      onTap:
          onTap ?? () => Get.toNamed(AppRoutes.EVENT_DETAILS, arguments: event),
      child: Container(
        decoration: BoxDecoration(
          color: AppTheme.containerColor,
          borderRadius: BorderRadius.circular(16.r),
          //border: Border.all(color: AppTheme.secondaryColor),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Colored Header
            Container(
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
              decoration: BoxDecoration(
                color: headerColor,
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(16.r),
                  topRight: Radius.circular(16.r),
                ),
              ),
              child: Row(
                children: [
                  Icon(Icons.calendar_today, color: AppTheme.white, size: 16.w),
                  SizedBox(width: 8.w),
                  Text(
                    event.categoryLabel.toUpperCase(),
                    style: TextStyle(
                      color: AppTheme.white,
                      fontSize: 12.sp,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1.2,
                    ),
                  ),
                ],
              ),
            ),
            // Event Details
            Padding(
              padding: EdgeInsets.all(16.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    event.title,
                    style: TextStyle(
                      color: AppTheme.white,
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  SizedBox(height: 12.h),
                  Row(
                    children: [
                      Icon(
                        Icons.access_time,
                        color: AppTheme.white.withValues(alpha: 0.5),
                        size: 14.w,
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        '${event.date} · ${_formatTime(event.time)}',
                        style: TextStyle(
                          color: AppTheme.white.withValues(alpha: 0.6),
                          fontSize: 13.sp,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 8.h),
                  _buildLocationLine(),
                  SizedBox(height: 16.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: EdgeInsets.symmetric(
                          horizontal: 12.w,
                          vertical: 6.h,
                        ),
                        decoration: BoxDecoration(
                          color: AppTheme.secondaryColor,
                          borderRadius: BorderRadius.circular(12.r),
                        ),
                        child: Text(
                          isPastEvent
                              ? '${event.attendingCount} attended'
                              : '${event.attendingCount} attending',
                          style: TextStyle(
                            color: AppTheme.white,
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      Container(
                        padding: EdgeInsets.symmetric(
                          horizontal: 20.w,
                          vertical: 8.h,
                        ),
                        decoration: BoxDecoration(
                          color: headerColor,
                          borderRadius: BorderRadius.circular(20.r),
                        ),
                        child: Text(
                          'View',
                          style: TextStyle(
                            color: AppTheme.white,
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w600,
                          ),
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
  }
}
