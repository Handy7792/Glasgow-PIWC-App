import 'package:url_launcher/url_launcher.dart';

import 'helpers.dart';

/// Opens web links, email addresses and map searches outside the app, so
/// YouTube, Instagram and Teams links open in their own app when installed.
class LinkLauncher {
  LinkLauncher._();

  /// A web link with "https://" added when the admin left it out; null when
  /// [raw] is empty or not a link.
  static Uri? webUri(String? raw) {
    var text = raw?.trim() ?? '';
    if (text.isEmpty) return null;
    if (!RegExp(r'^[a-z][a-z0-9+.-]*://', caseSensitive: false).hasMatch(text)) {
      text = 'https://$text';
    }
    final uri = Uri.tryParse(text);
    if (uri == null || uri.host.isEmpty || !uri.host.contains('.')) return null;
    return uri;
  }

  static bool isTeamsLink(String? raw) {
    final host = webUri(raw)?.host.toLowerCase() ?? '';
    return host == 'teams.microsoft.com' ||
        host.endsWith('.teams.microsoft.com') ||
        host == 'teams.live.com';
  }

  static Future<void> openWeb(String? raw) async {
    final uri = webUri(raw);
    if (uri == null) {
      Helpers.showError('This link is not available.');
      return;
    }
    await _open(uri);
  }

  static Future<void> openEmail(String address) =>
      _open(Uri(scheme: 'mailto', path: address.trim()));

  static Future<void> openMap(String address) => _open(Uri.https(
        'www.google.com',
        '/maps/search/',
        {'api': '1', 'query': address.trim()},
      ));

  /// Words admins type when an event has no real place to show on a map.
  static final _notAPlace = RegExp(
    r'^(online( only)?|virtual|zoom|teams|microsoft teams|tba|tbc|tbd|n/?a|none|-+)$',
    caseSensitive: false,
  );

  /// True when tapping the location can open Maps: there is a map link, or
  /// the location name is a real place.
  static bool canShowOnMap(String? name, String? mapLink) {
    if (webUri(mapLink) != null) return true;
    final text = name?.trim() ?? '';
    return text.isNotEmpty && !_notAPlace.hasMatch(text);
  }

  /// Opens the admin's Google Maps link when there is one, otherwise
  /// searches Maps for the location name.
  static Future<void> openLocation(String? name, String? mapLink) {
    if (webUri(mapLink) != null) return openWeb(mapLink);
    return openMap(name ?? '');
  }

  static Future<void> _open(Uri uri) async {
    try {
      if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
    } catch (e) {
      Helpers.showDebugLog('Could not open $uri: $e');
    }
    Helpers.showError('Could not open the link.');
  }
}
