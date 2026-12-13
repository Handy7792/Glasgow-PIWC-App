# Plan: tap an event's location to open it in Maps

Date: 2026-12-13 (updated: separate location name and Google Maps link)

## Problem

An event's location is shown as plain text, so members cannot tap it to see
where the event is.

## How it will work

The church admin fills in two fields on each event:

- **Location name**: what members read, for example "Stoneyburn Community
  Centre, Main St". This is the existing `location` field and stays required.
- **Google Maps link**: optional. The admin pastes the "Share" link from
  Google Maps, for example `https://maps.app.goo.gl/...`. This goes in a new
  field, `locationMapLink`.

In the app, tapping the location opens:

1. The Google Maps link, if the admin added one. This shows the exact pin.
2. Otherwise a Google Maps search for the location name, the same way the
   church address on the More screen works today. This means events that
   already exist become tappable straight away.
3. Nothing, if the location is empty or isn't a place ("Online", "TBC" and
   so on) and there is no link.

The new field copies the pattern the Teams link (`onlineLink`) already uses,
so every step below has a working example to follow.

## Changes

### 1. Backend (`apps/backend/src/app/modules/events/`)

- `events.interface.ts`: add `locationMapLink?: string`.
- `events.model.ts`: add `locationMapLink: { type: String, trim: true }`.
- `events.validation.ts`, for both create and update:
  - Accept an empty string, or an `https://` link.
  - Only accept Google Maps links: `google.com/maps`, `maps.google.*`,
    `maps.app.goo.gl` or `goo.gl/maps`. Anything else is rejected with
    "Please paste a Google Maps link."
- `events.service.ts`:
  - Return `locationMapLink` in the event data the app receives, next to
    `onlineLink`.
  - On update, an empty string removes the link (the same `$unset` handling
    as `onlineLink`).
- Existing events need no migration. The field is just missing until an
  admin adds a link.

### 2. Church admin: event form (`church-admin/src/components/EventForm.tsx`)

- Rename the "Location" label to **"Location name"**, with the placeholder
  "e.g. Stoneyburn Community Centre, Main St". The old placeholder suggested
  "Zoom Link", which no longer makes sense now that Teams links have their
  own field.
- Add a **"Google Maps link"** field under it:
  - Optional, `type="url"`, placeholder `https://maps.app.goo.gl/...`.
  - Help text: "Optional. In Google Maps, find the place, tap Share, copy
    the link and paste it here. Members can tap the location in the app to
    open it."
  - It is sent the same way as `onlineLink`. On edit, an empty value clears
    it.
- In the preview card on the form, show the location with a map icon when a
  link is set.

### 3. Church admin: events list (`church-admin/src/app/church/events/page.tsx`)

- Under the location in the table, show an "Open in Maps" link when
  `locationMapLink` is set (the same style as the Teams link already there).

### 4. Church admin: church page event form (`church-admin/src/app/admin/churches/[id]/page.tsx`)

- This page has its own event form with a `location` field. Add the same
  "Google Maps link" field there, and include it when creating or editing an
  event.

### 5. App: event model (`flutter/lib/data/models/events_model.dart`)

- Add `String? locationMapLink`, read from JSON (strings only, the same way
  as `onlineLink`), and include it in `copyWith`.

### 6. App: `LinkLauncher` (`lib/core/utils/link_launcher.dart`)

- Add `canShowOnMap(EventModel)` (or one that takes the name and the link).
  It is true when there is a map link, or the name is a real place (not
  empty, "Online", "Virtual", "Zoom", "Teams", "TBA", "TBC", "TBD" or "N/A").
- Add `openEventLocation(name, mapLink)`:
  - If there is a link, open it with `openWeb`. Google Maps opens it in its
    app if installed, otherwise in the browser.
  - Otherwise use `openMap(name)`.

### 7. App: event details and past event details screens

- In `event_details_view.dart` and `events_history_details_view.dart`, make
  the LOCATION row tappable when `canShowOnMap` is true.
- Show a small "Open in Maps" hint under the name and a map arrow icon on
  the right.

### 8. App: events list card (`core/widgets/cards/event_card.dart`)

- Make the location line open Maps. The rest of the card still opens the
  event details.

### 9. Home screen "Upcoming events" card

- No change. Its short line mixes time and location, and tapping it opens
  the event details, where the location can be tapped.

## Not changing

- No map shown inside the app and no Google Maps API key.
- The super admin panel has no event form, so it needs no changes.

## Checks

- Backend type-check, church-admin type-check and `flutter analyze lib` all
  pass with no new issues.
- Validation test:
  - A `maps.app.goo.gl` link and a `google.com/maps` link are accepted.
  - A non-Maps link is rejected.
  - An empty string clears the link.
- Tests by hand:
  - Admin adds an event with a name and a Maps link: tapping it in the app
    opens that exact pin.
  - Admin removes the link: tapping it searches the name.
  - An old event with no link: tapping it searches the name.
  - An "Online" event with no link shows no tap hint.
  - Tapping the rest of an events list card still opens the details.
