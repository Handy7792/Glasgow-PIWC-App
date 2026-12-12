import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:get/get.dart';
import '../../config/constants/api_constants.dart';
import '../../data/models/church_model.dart';
import 'api_client.dart';
import 'storage_service.dart';

/// Result of sending a church request.
typedef ChurchRequestResult = ({bool ok, String message});

class ChurchService extends GetxService {
  static const String _storageKey = 'active_church_json';
  static const String _idKey = 'active_church_id';
  static const String _allAccessKey = 'church_all_access';

  final Rx<ChurchModel?> activeChurchRx = Rx<ChurchModel?>(null);
  ChurchModel? get activeChurch => activeChurchRx.value;

  /// Members chose their church once; only these can switch freely.
  final allChurchesAccess = false.obs;

  /// Guests must create an account before sending a request.
  final canSendRequests = false.obs;

  final pendingRequests = <ChurchRequestModel>[].obs;

  ChurchRequestModel? pendingOf(String type) =>
      pendingRequests.firstWhereOrNull((r) => r.type == type);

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
      allChurchesAccess.value = await StorageService.getBool(_allAccessKey) ?? false;
    } catch (e) {
      debugPrint('Error loading saved church: $e');
    }
    return this;
  }

  /// Switches the church shown in the app (on this phone only).
  Future<void> setActiveChurch(ChurchModel church) async {
    if (activeChurch?.id == church.id && activeChurch?.name == church.name) return;
    activeChurchRx.value = church;
    try {
      await StorageService.setString(_storageKey, jsonEncode(church.toJson()));
      await StorageService.setString(_idKey, church.id);
    } catch (e) {
      debugPrint('Error saving church: $e');
    }
  }

  ApiClient get _api => Get.find<ApiClient>();

  static String _message(dynamic data, String fallback) {
    if (data is Map && data['message'] is String && (data['message'] as String).isNotEmpty) {
      return data['message'];
    }
    return fallback;
  }

  void _applyAccess(Map data) {
    allChurchesAccess.value = data['allChurchesAccess'] == true;
    StorageService.setBool(_allAccessKey, allChurchesAccess.value);
    canSendRequests.value = data['canSendRequests'] == true;
    final pending = data['pendingRequests'];
    pendingRequests.assignAll(pending is List
        ? pending.whereType<Map>().map((r) => ChurchRequestModel.fromJson(Map<String, dynamic>.from(r)))
        : const <ChurchRequestModel>[]);
  }

  /// Brings the phone in line with the church saved on the account:
  /// the account's church wins (covers reinstalling the app); a church chosen
  /// on the phone before this version is saved to the account once.
  /// Returns false when the server could not be reached.
  Future<bool> syncWithServer() async {
    try {
      final response = await _api.getData(ApiConstants.churchAccess);
      if (response.statusCode != 200 || response.data?['data'] is! Map) return false;
      final data = Map<String, dynamic>.from(response.data['data']);
      _applyAccess(data);

      final serverChurch = data['church'];
      if (serverChurch is Map) {
        final church = ChurchModel.fromJson(Map<String, dynamic>.from(serverChurch));
        if (church.id.isNotEmpty && (activeChurch == null || !allChurchesAccess.value)) {
          await setActiveChurch(church);
        }
      } else if (activeChurch != null) {
        await saveChurchToAccount(activeChurch!);
      }
      return true;
    } catch (e) {
      debugPrint('Error syncing church access: $e');
      return false;
    }
  }

  /// Saves the member's church on their account (first choice, or a switch
  /// by someone with all-churches access). False when the server refused.
  Future<bool> saveChurchToAccount(ChurchModel church) async {
    try {
      final response = await _api.putData(ApiConstants.myChurch, {'church': church.id});
      if (response.statusCode == 200 && response.data?['data'] is Map) {
        _applyAccess(response.data['data']);
        return true;
      }
    } catch (e) {
      debugPrint('Error saving church to account: $e');
    }
    return false;
  }

  /// Picks a church from the picker: saved on the account, then shown.
  /// When the account already has another church (e.g. chosen on another
  /// phone), that one is used instead.
  Future<void> chooseChurch(ChurchModel church) async {
    final saved = await saveChurchToAccount(church);
    if (saved) {
      await setActiveChurch(church);
      return;
    }
    // Offline, or the account has a church already: the server decides.
    final synced = await syncWithServer();
    if (!synced) await setActiveChurch(church);
  }

  Future<ChurchRequestResult> _sendRequest(Map<String, dynamic> body) async {
    try {
      final response = await _api.postData(ApiConstants.churchRequests, body);
      final ok = response.statusCode == 200 || response.statusCode == 201;
      if (ok) await syncWithServer();
      return (
        ok: ok,
        message: _message(
          response.data,
          ok ? 'Request sent.' : 'Could not send the request. Please try again.',
        ),
      );
    } catch (e) {
      return (ok: false, message: 'Could not send the request. Please try again.');
    }
  }

  Future<ChurchRequestResult> requestChange(ChurchModel to, {String? reason}) =>
      _sendRequest({
        'type': 'change',
        'toChurch': to.id,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      });

  Future<ChurchRequestResult> requestAllChurches({String? reason}) => _sendRequest({
        'type': 'all_access',
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      });

  Future<bool> cancelRequest(String id) async {
    try {
      final response = await _api.deleteData('${ApiConstants.churchRequests}/$id');
      await syncWithServer();
      return response.statusCode == 200;
    } catch (_) {
      return false;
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
