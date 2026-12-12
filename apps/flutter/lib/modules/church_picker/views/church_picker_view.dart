import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../config/themes/app_theme.dart';
import '../../../config/constants/image_paths.dart';
import '../../../core/services/church_service.dart';
import '../controllers/church_picker_controller.dart';

class ChurchPickerView extends GetView<ChurchPickerController> {
  final bool isModal;

  const ChurchPickerView({super.key, this.isModal = false});

  static Future<void> showModal(BuildContext context) {
    if (!Get.isRegistered<ChurchPickerController>()) {
      Get.put(ChurchPickerController());
    }
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        height: MediaQuery.of(context).size.height * 0.85,
        decoration: BoxDecoration(
          color: Theme.of(context).scaffoldBackgroundColor,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: const ChurchPickerView(isModal: true),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // If not registered yet (e.g. standalone view), ensure controller is present
    final c = Get.isRegistered<ChurchPickerController>()
        ? Get.find<ChurchPickerController>()
        : Get.put(ChurchPickerController());

    final churchService = Get.find<ChurchService>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isModal ? Colors.transparent : null,
      appBar: AppBar(
        title: Text(
          isModal ? 'Switch Church' : 'Select Your Church',
          style: TextStyle(
            fontSize: 20.sp,
            fontWeight: FontWeight.bold,
          ),
        ),
        centerTitle: true,
        automaticallyImplyLeading: isModal,
        elevation: 0,
        backgroundColor: Colors.transparent,
      ),
      body: SafeArea(
        child: Column(
          children: [
            // Header instruction
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 8.h),
              child: Text(
                isModal
                    ? 'Choose a church to personalize your sermons, events, and community updates.'
                    : 'Choose your church for sermons, events and community updates. '
                        'Choose carefully: changing it later needs approval from the church office.',
                style: TextStyle(
                  fontSize: 13.sp,
                  color: isDark ? Colors.white70 : Colors.black54,
                ),
                textAlign: TextAlign.center,
              ),
            ),

            // Search Bar
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 8.h),
              child: Container(
                decoration: BoxDecoration(
                  color: isDark ? AppTheme.cardColor : Colors.white,
                  borderRadius: BorderRadius.circular(14.r),
                  border: Border.all(
                    color: isDark ? Colors.white12 : Colors.black12,
                  ),
                ),
                child: TextField(
                  controller: c.searchController,
                  onChanged: (val) => c.searchQuery.value = val,
                  decoration: InputDecoration(
                    hintText: 'Search by church name, city, or location...',
                    hintStyle: TextStyle(
                      fontSize: 13.sp,
                      color: isDark ? Colors.white38 : Colors.black38,
                    ),
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: Obx(() => c.searchQuery.value.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              c.searchController.clear();
                              c.searchQuery.value = '';
                            },
                          )
                        : const SizedBox.shrink()),
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.symmetric(vertical: 12.h),
                  ),
                ),
              ),
            ),

            // Church List
            Expanded(
              child: Obx(() {
                if (c.isLoading.value) {
                  return const Center(child: CircularProgressIndicator());
                }

                final list = c.filteredChurches;
                if (list.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.church_outlined, size: 48.w, color: Colors.grey),
                        SizedBox(height: 12.h),
                        Text(
                          'No churches found matching your search.',
                          style: TextStyle(fontSize: 14.sp, color: Colors.grey),
                        ),
                      ],
                    ),
                  );
                }

                return ListView.separated(
                  padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 12.h),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => SizedBox(height: 12.h),
                  itemBuilder: (context, index) {
                    final church = list[index];
                    final isSelected =
                        churchService.activeChurch?.id == church.id ||
                        (churchService.activeChurch == null && church.isDefault);

                    return InkWell(
                      onTap: () => c.selectChurch(church, isModal: isModal),
                      borderRadius: BorderRadius.circular(16.r),
                      child: Container(
                        padding: EdgeInsets.all(14.w),
                        decoration: BoxDecoration(
                          color: isDark ? AppTheme.cardColor : Colors.white,
                          borderRadius: BorderRadius.circular(16.r),
                          border: Border.all(
                            color: isSelected
                                ? AppTheme.primaryColor
                                : (isDark ? Colors.white10 : Colors.black.withValues(alpha: 0.06)),
                            width: isSelected ? 2 : 1,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.03),
                              blurRadius: 8,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Row(
                          children: [
                            // Church Logo
                            Container(
                              width: 48.w,
                              height: 48.w,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: isDark ? Colors.white10 : Colors.grey.shade100,
                              ),
                              child: ClipOval(
                                child: (church.logoUrl != null && church.logoUrl!.isNotEmpty)
                                    ? CachedNetworkImage(
                                        imageUrl: church.logoUrl!,
                                        fit: BoxFit.cover,
                                        placeholder: (context, url) =>
                                            const Center(child: CircularProgressIndicator(strokeWidth: 2)),
                                        errorWidget: (context, url, error) => Image.asset(
                                          ImagePaths.appLogo,
                                          fit: BoxFit.cover,
                                        ),
                                      )
                                    : Image.asset(
                                        ImagePaths.appLogo,
                                        fit: BoxFit.cover,
                                      ),
                              ),
                            ),
                            SizedBox(width: 14.w),

                            // Church Info
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          church.name,
                                          style: TextStyle(
                                            fontSize: 15.sp,
                                            fontWeight: FontWeight.bold,
                                            color: isDark ? AppTheme.white : AppTheme.black,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                      if (church.isDefault) ...[
                                        SizedBox(width: 6.w),
                                        Container(
                                          padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                                          decoration: BoxDecoration(
                                            color: AppTheme.primaryColor.withValues(alpha: 0.12),
                                            borderRadius: BorderRadius.circular(6.r),
                                          ),
                                          child: Text(
                                            'Default',
                                            style: TextStyle(
                                              fontSize: 10.sp,
                                              fontWeight: FontWeight.bold,
                                              color: AppTheme.primaryColor,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                  SizedBox(height: 4.h),
                                  Row(
                                    children: [
                                      Icon(Icons.location_on_outlined, size: 14.w, color: Colors.grey),
                                      SizedBox(width: 4.w),
                                      Expanded(
                                        child: Text(
                                          church.city != null && church.city!.isNotEmpty
                                              ? '${church.city}, ${church.country ?? "UK"}'
                                              : (church.address ?? 'United Kingdom'),
                                          style: TextStyle(
                                            fontSize: 12.sp,
                                            color: isDark ? Colors.white70 : Colors.black54,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),

                            // Selected indicator
                            if (isSelected)
                              Container(
                                margin: EdgeInsets.only(left: 8.w),
                                decoration: const BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: AppTheme.primaryColor,
                                ),
                                padding: EdgeInsets.all(4.w),
                                child: const Icon(
                                  Icons.check,
                                  size: 16,
                                  color: Colors.white,
                                ),
                              ),
                          ],
                        ),
                      ),
                    );
                  },
                );
              }),
            ),
          ],
        ),
      ),
    );
  }
}
