# PIWC Stoneyburn: Sermon Sync, Notifications, Teams Links, Social Links

Source: `PIWC_Stoneyburn_App_Sync_and_Feature_Request-v3.docx` (12 Dec 2026) and handy_7's note that
"all notifications are on, yet none came for events or new sermons" (on an iPhone).

## 0. Root causes from the code review

| # | Symptom | Cause in the code |
|---|---|---|
| A | Home "Latest Sermon" is stuck on *The Life-Giving Spirit* (29 min) while Watch Live shows *This Kind* (2h 21min) | Two different sources. Watch Live reads YouTube directly (`watchLive.service.ts` `getRecentVideos`). The Home card reads the hand-made `Sermon` collection (`GET /sermons/latest`). Nobody added *This Kind* to it, and the 29 min was typed in by hand. |
| B | `/sermons/latest` order | `sermon.service.ts:115` sorts by `createdAt`, not the sermon `date`. A late-added old sermon jumps to the top. |
| C | No "new sermon" push | The push fires only in `SermonService.createSermon` (admin adds a sermon). YouTube uploads never create a sermon, so nothing is sent. |
| D | No push for events | `events.service.ts` sends nothing when an event is published. The only event push is `eventReminderCron`, which goes to people who RSVP'd. |
| E | Event reminders reach nobody | `sendNotificationToUsers` looks up tokens by `user`, but every token is saved with `user: null` (`notification_service.dart` sends `"user": null`; `/notifications/save-token` has no auth). |
| F | **iPhone gets no push at all (likely the main reason for handy_7)** | `ios/Runner.xcodeproj/project.pbxproj` sets `CODE_SIGN_ENTITLEMENTS = Runner/RunnerDebug.entitlements` only for **Debug**. Release and Profile (TestFlight / App Store builds) have no `aps-environment`, so APNs never delivers. |
| G | iOS topic join can fail silently | `syncTopicSubscriptions()` runs at start, before the APNs token exists; `subscribeToTopic` errors are caught and only logged, and it is not retried until the next launch or church change. |
| H | YouTube / Instagram not clickable | `more_view.dart` `_buildConnectRow` shows the URL as plain `Text`; no `onTap`. Email and Website rows have the same problem. |
| I | No Teams link on events | `Event` schema has no link field; admin form and app detail screen have nothing for it. |
| J | (seen in screenshot) Watch Live dates show `2026-12-10T14:54:49Z` | `watch_live_view.dart:567` uses `publishedAt` instead of `publishedFormatted`. |

Also: the Home card shows "Recent" instead of the sermon date.

---

## 1. Sermon sync from YouTube (fixes A, B, C)

Make YouTube the single source: new channel uploads become `Sermon` records automatically.
That fixes the Home card, the Sermons tab and the "new sermon" push in one go, and keeps
admin-added sermons working.

**Backend**
1. `sermon.model.ts`: add `youtube_video_id` (String, unique, sparse) and `source` (`'manual' | 'youtube'`, default `manual`).
2. New `app/cron/youtubeSermonSyncCron.ts`, every 30 min, per active church with a YouTube channel id + key:
   - Read the channel's **uploads playlist** (`channels?part=contentDetails` once, cached, then
     `playlistItems?playlistId=UU…`): 1 quota unit per call, not 100 like `search`.
   - Fetch `videos?part=contentDetails,snippet,liveStreamingDetails` for the new ids.
   - Skip: live/upcoming (`liveBroadcastContent != 'none'`), videos under 10 min (the 19-sec
     "Live Stream" clip), ids already in `Sermon`.
   - Create the sermon: `title` = first part of the title before ` | `, `speaker` = second part
     (fallback: channel name), `date` = `publishedAt` (or `actualStartTime`), `duration_seconds`
     from ISO-8601, `thumbnail_url` (high/maxres), `video_url` = watch URL, `source: 'youtube'`.
   - Go through `SermonService.createSermon` so the push goes out. First run per church:
     backfill silently (no push) so members don't get 20 notifications.
   - Match existing manual sermons by video id parsed from `video_url` and set `youtube_video_id`
     and the real duration on them instead of making duplicates (fixes the 29 min).
3. `getLatestSermons` and `getAllSermons` default sort: `date: -1` then `createdAt: -1`.
4. Admin: `POST /sermons/sync-youtube` (church admin) to run it now; button on the church-admin Sermons page.

**App**
5. Home card: show the sermon date ("10 Dec") instead of "Recent".
6. Pull-to-refresh already reloads `fetchLatestSermon`; nothing else needed.

## 2. Notifications (fixes D, E, F, G)

**iOS build (F) — do first, it needs a new App Store build**
1. Add `Runner/Runner.entitlements` with `aps-environment = production`; set
   `CODE_SIGN_ENTITLEMENTS` for Release and Profile.
2. Check in Xcode that the Push Notifications capability is on for `com.piwc.stoneyburn`, and
   in Firebase console that the APNs auth key (.p8) is uploaded for production.

**App**
3. `notification_service.dart`: on iOS wait for the APNs token (reuse `getFcmTokenSafely`)
   before `_syncTopics`; re-run the sync on `onTokenRefresh` and when the app comes back to the
   foreground; don't mark the church as subscribed if a subscribe call failed.
4. Add `event` to the `topics` list and a toggle in Settings.
5. Send the token with the logged-in user's id (call save-token again after login/logout).

**Backend**
6. `/notifications/save-token`: optional auth; take `user` from the JWT when present.
7. `sendNotificationToChurch` type gets `'event'`; `EventService.createEvent` (and update when
   `isDraft` goes true → false) sends "New event: <title> · <date>" with `{ type: 'event', eventId }`
   (the app already routes this type).
8. Keep the old-version fallback (plain topics) for the default church, as today.

**Check after release**
9. Send a test from church-admin → Notifications to the Stoneyburn church; confirm on one iPhone
   and one Android, app in background and closed. `NotificationLog` success counts should be > 0.
10. Reply to handy_7: update the app from the App Store, open it once, keep notifications on.

## 3. Microsoft Teams link on events (fixes I)

1. Backend: `onlineLink` (String, optional, must be `https://`, validated in `events.validation.ts`)
   in schema, interface and the event responses. Accept any meeting URL; label "Join on Teams" when
   the host is `teams.microsoft.com` / `teams.live.com`, otherwise "Join online".
2. Church-admin `events` form: "Online meeting link (Teams)" field, shown in the list too.
3. App `events_model.dart` + `event_details` view: a "Join on Teams" button that opens the link with
   `url_launcher` (`LaunchMode.externalApplication` so the Teams app opens). Small "Online" badge on
   the event card when a link is set.
4. Include the link in the new-event push data.

## 4. Clickable social links (fixes H)

1. `more_view.dart` `_buildConnectRow`: optional `onTap`; YouTube, Instagram, Website open with
   `url_launcher` external mode (opens the YouTube / Instagram app if installed), Email opens `mailto:`,
   Address opens maps. Show a short label ("@piwcstoneyburn", "YouTube channel") instead of the raw
   URL; hide the row when not set instead of "Not Available".
2. Add `https://` when the admin saved a link without it.
3. iOS `Info.plist` `LSApplicationQueriesSchemes`: `youtube`, `instagram`, `msteams`, `mailto`.

## 5. Small fixes

- Watch Live list: use `publishedFormatted` (J).

## Order and release

1. iOS entitlements + notification app fixes + backend push for events (biggest member impact).
2. YouTube sermon sync + sort fix (backend only; Home card fixes itself without an app update).
3. Teams link (backend + admin + app).
4. Social links + small fixes (app).

Backend parts (1 sync, events push, save-token auth, Teams field) ship with one deploy and work with
the current app. App parts go into one new build for both stores.
Per house rules: work on `main`, push to both repos, keep the old Hostinger system running.
