import 'package:flutter/material.dart';
import 'package:get/get.dart';
import '../../../data/models/church_model.dart';
import '../../../core/services/church_service.dart';
import '../../../config/routes/app_pages.dart';
import '../../home/controllers/home_controller.dart';
import '../../sermons/controllers/sermons_controller.dart';
import '../../watch_live/controllers/watch_live_controller.dart';

class ChurchPickerController extends GetxController {
  final ChurchService _churchService = Get.find<ChurchService>();

  final RxList<ChurchModel> churches = <ChurchModel>[].obs;
  final RxBool isLoading = true.obs;
  final RxString searchQuery = ''.obs;
  final TextEditingController searchController = TextEditingController();

  List<ChurchModel> get filteredChurches {
    if (searchQuery.value.trim().isEmpty) {
      return churches;
    }
    final q = searchQuery.value.toLowerCase().trim();
    return churches.where((c) {
      return c.name.toLowerCase().contains(q) ||
          (c.city != null && c.city!.toLowerCase().contains(q)) ||
          (c.address != null && c.address!.toLowerCase().contains(q));
    }).toList();
  }

  @override
  void onInit() {
    super.onInit();
    loadChurches();
  }

  @override
  void onClose() {
    searchController.dispose();
    super.onClose();
  }

  Future<void> loadChurches() async {
    try {
      isLoading.value = true;
      final list = await _churchService.fetchChurches();
      churches.assignAll(list);
    } catch (_) {
    } finally {
      isLoading.value = false;
    }
  }

  Future<void> selectChurch(ChurchModel church, {bool isModal = false}) async {
    // The first choice is kept; ask before saving it.
    if (!isModal && !_churchService.allChurchesAccess.value) {
      final confirmed = await Get.dialog<bool>(
        AlertDialog(
          title: Text('Join ${church.name}?'),
          content: const Text(
            'This will be your church in the app. To change it later you will need to '
            'send a request for the church office to approve.',
          ),
          actions: [
            TextButton(onPressed: () => Get.back(result: false), child: const Text('Go back')),
            FilledButton(onPressed: () => Get.back(result: true), child: const Text('Join')),
          ],
        ),
      );
      if (confirmed != true) return;
    }
    // Saved on the account too: members choose once, then send a request
    // to change (unless they have access to all churches).
    await _churchService.chooseChurch(church);

    // If controllers exist, reload content for newly active church
    if (Get.isRegistered<HomeController>()) {
      try {
        Get.find<HomeController>().refreshHome();
      } catch (_) {}
    }
    if (Get.isRegistered<SermonsController>()) {
      try {
        Get.find<SermonsController>().refreshData();
      } catch (_) {}
    }
    if (Get.isRegistered<WatchLiveController>()) {
      try {
        Get.find<WatchLiveController>().fetchData();
      } catch (_) {}
    }

    if (isModal) {
      Get.back();
    } else {
      Get.offAllNamed(AppRoutes.BOTTOM_NAV_BAR);
    }
  }
}
