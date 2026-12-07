import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:handy/config/themes/app_theme.dart';
import 'package:handy/modules/events/views/events_view.dart';
import 'package:handy/modules/give/views/give_view.dart';
import 'package:handy/modules/more/views/more_view.dart';
import 'package:handy/modules/sermons/views/sermons_view.dart';
import '../controllers/bottom_nab_bar.dart';
import '../../home/views/home_view.dart';

class BottomNavBarView extends GetView<BottomNavBarController> {
  const BottomNavBarView({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      color: AppTheme.black,
      child: PopScope(
        canPop: false,
        onPopInvokedWithResult: (bool didPop, dynamic result) async {
          if (didPop) return;
          final bool shouldPop = await controller.handleBackButton();
          if (shouldPop) {
            SystemNavigator.pop();
          }
        },
        child: Obx(() {
          final dark = Theme.of(context).brightness == Brightness.dark;
          final onHome = controller.currentIndex.value == 0;
          return Scaffold(
            // Behind the floating bar: match the page shown above it.
            backgroundColor: onHome
                ? HomePalette(dark).background
                : Theme.of(context).scaffoldBackgroundColor,
            body: IndexedStack(
              index: controller.currentIndex.value,
              children: const [
                HomeView(),
                SermonsView(),
                GiveView(),
                EventsView(),
                MoreView(),
              ],
            ),
            bottomNavigationBar: _buildBar(dark),
          );
        }),
      ),
    );
  }

  static const _items = [
    (Icons.home_outlined, Icons.home_rounded, 'Home'),
    (Icons.smart_display_outlined, Icons.smart_display_rounded, 'Sermons'),
    (Icons.favorite_border_rounded, Icons.favorite_rounded, 'Give'),
    (Icons.calendar_today_outlined, Icons.calendar_today_rounded, 'Events'),
    (Icons.more_horiz_rounded, Icons.more_horiz_rounded, 'More'),
  ];

  /// Floating navy bar with rounded ends; the active tab is yellow.
  Widget _buildBar(bool dark) {
    return SafeArea(
      top: false,
      minimum: EdgeInsets.only(bottom: 12.h),
      child: Container(
        margin: EdgeInsets.symmetric(horizontal: 14.w),
        height: 72.h,
        decoration: BoxDecoration(
          color: dark ? const Color(0xFF0E1552) : HomePalette.navy,
          borderRadius: BorderRadius.circular(28.r),
          border: dark ? Border.all(color: Colors.white.withValues(alpha: 0.12)) : null,
          boxShadow: [
            BoxShadow(
              color: HomePalette.navy.withValues(alpha: dark ? 0.5 : 0.25),
              blurRadius: 20,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Row(
          children: [
            for (var i = 0; i < _items.length; i++)
              Expanded(
                child: Semantics(
                  button: true,
                  selected: controller.currentIndex.value == i,
                  label: _items[i].$3,
                  excludeSemantics: true,
                  child: InkWell(
                    onTap: () => controller.changeTab(i),
                    borderRadius: BorderRadius.circular(20.r),
                    splashColor: Colors.transparent,
                    highlightColor: Colors.white.withValues(alpha: 0.05),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          controller.currentIndex.value == i ? _items[i].$2 : _items[i].$1,
                          size: 24.w,
                          color: controller.currentIndex.value == i
                              ? HomePalette.yellow
                              : Colors.white.withValues(alpha: 0.8),
                        ),
                        SizedBox(height: 4.h),
                        Text(
                          _items[i].$3,
                          maxLines: 1,
                          style: GoogleFonts.manrope(
                            fontSize: 12.sp,
                            fontWeight: controller.currentIndex.value == i ? FontWeight.w700 : FontWeight.w500,
                            color: controller.currentIndex.value == i
                                ? HomePalette.yellow
                                : Colors.white.withValues(alpha: 0.8),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
