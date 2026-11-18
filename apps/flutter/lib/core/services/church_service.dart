import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:get/get.dart';
import '../../data/models/church_model.dart';
import 'api_client.dart';
import 'storage_service.dart';

class ChurchService extends GetxService {
  static const String _storageKey = 'active_church_json';
  static const String _idKey = 'active_church_id';

  final Rx<ChurchModel?> activeChurchRx = Rx<ChurchModel?>(null);
  ChurchModel? get activeChurch => activeChurchRx.value;

  String get activeChurchName => activeChurch?.name ?? 'PIWC Stoneyburn';
  String? get activeChurchLogo => activeChurch?.logoUrl;

  @override
  void onInit() {
    super.onInit();
    init();
  }

  Future<ChurchService> init() async {
    try {
      final jsonStr = await StorageService.getString(_storageKey);
      if (jsonStr.isNotEmpty) {
        final Map<String, dynamic> data = jsonDecode(jsonStr);
        activeChurchRx.value = ChurchModel.fromJson(data);
      }
    } catch (e) {
      debugPrint('Error loading saved church: $e');
    }
    return this;
  }

  Future<void> setActiveChurch(ChurchModel church) async {
    activeChurchRx.value = church;
    try {
      await StorageService.setString(_storageKey, jsonEncode(church.toJson()));
      await StorageService.setString(_idKey, church.id);
    } catch (e) {
      debugPrint('Error saving church: $e');
    }
  }

  Future<List<ChurchModel>> fetchChurches({String? searchTerm}) async {
    try {
      final apiClient = Get.find<ApiClient>();
      String url = '/churches?isActive=true&limit=50';
      if (searchTerm != null && searchTerm.trim().isNotEmpty) {
        url += '&searchTerm=${Uri.encodeComponent(searchTerm.trim())}';
      }

      final response = await apiClient.getData(url);
      if (response.statusCode == 200 && response.data != null) {
        final dynamic rawList = response.data['data'] ?? response.data;
        if (rawList is List) {
          final list = rawList.map((item) => ChurchModel.fromJson(item)).toList();
          return list;
        }
      }
    } catch (e) {
      debugPrint('Error fetching churches: $e');
    }
    return [ChurchModel.defaultChurch];
  }
}
