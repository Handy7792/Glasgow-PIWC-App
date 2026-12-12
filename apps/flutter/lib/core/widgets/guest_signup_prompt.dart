import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';

import '../../config/routes/app_pages.dart';
import '../../config/themes/app_theme.dart';
import '../services/auth_service.dart';
import '../services/church_service.dart';
import '../services/storage_service.dart';

/// Asks guests to create an account so their activity is kept if they change
/// phone or reinstall. Shown at most once a day, never on the very first
/// launch (straight after choosing a church).
class GuestSignupPrompt {
  GuestSignupPrompt._();

  static const _lastShownKey = 'guest_signup_prompt_last_shown';
  static const _interval = Duration(days: 1);
  static bool _shownThisRun = false;

  static Future<void> maybeShow() async {
    if (_shownThisRun) return;
    if (!Get.isRegistered<AuthService>() || Get.find<AuthService>().isLoggedIn.value) return;
    if (!Get.isRegistered<ChurchService>() || Get.find<ChurchService>().activeChurch == null) return;

    final now = DateTime.now().millisecondsSinceEpoch;
    final last = await StorageService.getInt(_lastShownKey);
    if (last <= 0) {
      // First launch: start the clock, ask next time.
      await StorageService.setInt(_lastShownKey, now);
      return;
    }
    if (now - last < _interval.inMilliseconds) return;

    // Let the home screen settle first.
    await Future.delayed(const Duration(seconds: 2));
    if (Get.find<AuthService>().isLoggedIn.value) return;
    if (Get.isDialogOpen == true || Get.isBottomSheetOpen == true) return;
    if (Get.currentRoute != AppRoutes.BOTTOM_NAV_BAR) return;

    _shownThisRun = true;
    await StorageService.setInt(_lastShownKey, now);
    await Get.dialog(const _GuestSignupDialog(), barrierDismissible: true);
  }
}

class _GuestSignupDialog extends StatelessWidget {
  const _GuestSignupDialog();

  static const _benefits = [
    (Icons.bookmark_rounded, 'Saved sermons'),
    (Icons.local_fire_department_rounded, 'Devotional and Bible reading progress'),
    (Icons.volunteer_activism_rounded, 'Your prayer requests'),
    (Icons.event_available_rounded, 'Events you are going to'),
  ];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final muted = theme.textTheme.bodyMedium?.color?.withValues(alpha: 0.7);

    return Dialog(
      insetPadding: EdgeInsets.symmetric(horizontal: 24.w),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24.r)),
      child: Padding(
        padding: EdgeInsets.fromLTRB(22.w, 24.h, 22.w, 12.h),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: EdgeInsets.all(14.w),
              decoration: BoxDecoration(
                color: AppTheme.primaryColor.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.cloud_done_rounded, color: AppTheme.primaryColor, size: 34.w),
            ),
            SizedBox(height: 14.h),
            Text(
              'Keep your activity safe',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 20.sp, fontWeight: FontWeight.bold),
            ),
            SizedBox(height: 8.h),
            Text(
              'You are using the app as a guest. Create a free account so you don\'t lose '
              'these if you change phone or reinstall the app:',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14.sp, color: muted, height: 1.4),
            ),
            SizedBox(height: 14.h),
            for (final b in _benefits)
              Padding(
                padding: EdgeInsets.symmetric(vertical: 4.h),
                child: Row(
                  children: [
                    Icon(b.$1, size: 18.w, color: AppTheme.warningColor),
                    SizedBox(width: 10.w),
                    Expanded(child: Text(b.$2, style: TextStyle(fontSize: 14.sp))),
                  ],
                ),
              ),
            SizedBox(height: 18.h),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () {
                  Get.back();
                  // Registering upgrades the guest account, so nothing is lost.
                  Get.toNamed(AppRoutes.REGISTER);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primaryColor,
                  padding: EdgeInsets.symmetric(vertical: 14.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                ),
                child: Text(
                  'Create free account',
                  style: TextStyle(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.bold),
                ),
              ),
            ),
            SizedBox(height: 4.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                TextButton(
                  onPressed: () {
                    Get.back();
                    Get.toNamed(AppRoutes.LOGIN);
                  },
                  child: const Text('I have an account'),
                ),
                TextButton(
                  onPressed: () => Get.back(),
                  child: Text('Not now', style: TextStyle(color: muted)),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
