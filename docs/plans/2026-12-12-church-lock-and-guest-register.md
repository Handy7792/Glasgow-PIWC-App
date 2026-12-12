# Church lock (Option B), access requests, guest sign-up prompt

## What the client decided

- **Option B.** People choose their church the first time they open the app. After that, changing church is hidden.
- To change church they send a request from the app. **Sending a request needs an account**, so the admin knows who it is.
- **The super admin approves** change requests.
- **Access to all churches:** special users send an "all churches" request from the app and the super admin approves it.
  The client named two people (Daniel.addo@copuk.org, Daniel.danso@copuk.org). They are not given access
  automatically. They request it like anyone else, and the super admin can also grant it directly from the Users page.
- **New:** when a guest opens the app, show a popup asking them to create an account so they don't lose their
  activity (saved sermons, devotional progress, RSVPs, prayer requests) if they change phone or reinstall.

(Quick access icons and the live service card from the same email are already done.)

## How it works today (from the code)

- The app keeps the chosen church only on the phone (`ChurchService`, `active_church_id`) and sends it as the
  `x-church-id` header. The server trusts the header (`churchContext.ts`), so any church can be reached.
- Members (`USER`) and guests (`GUEST`) have no church saved on the server. Only church admins do.
- Guests already have a server account tied to the phone's device id (`/auth/device-init`). The device id is kept in
  secure storage (iOS Keychain), so on iPhone it usually survives a reinstall.
- Registering on a guest's phone **upgrades** the guest account, so the guest's data is kept.
  Signing in to an existing account **deletes** the guest account and its data (`auth.service.ts` login).
- After sign-out the app creates a new guest with no church, which would let someone get around the lock.

## 1. Backend

**Data**
1. `User`: keep `church`; add `allChurchesAccess: Boolean` (default false). Set `church` for guests and members too.
2. New `ChurchRequest` collection: `user`, `type` (`change` | `all_access`), `fromChurch`, `toChurch` (change only),
   `reason`, `status` (`pending` | `approved` | `rejected`), `reviewedBy`, `reviewedAt`, `reviewNote`, timestamps.
   At most one pending request per user and type.

**Member endpoints** (signed-in guests and members)
3. `GET /users/me/church-access` → `{ church, allChurchesAccess, pendingRequests }`.
4. `POST /users/me/church { churchId }`: saves the first choice. Refused once a church is saved, unless the
   user has all-churches access (then it just switches). This also moves current users: the first time the new
   app runs, it saves the church already chosen on the phone.
5. `POST /church-requests { type, toChurch?, reason? }`: members only (guests get "create an account first").
   `GET /church-requests/mine`, `DELETE /church-requests/:id` (cancel while pending).

**Super admin endpoints**
6. `GET /church-requests?status=&type=` (with user name, email, from/to church), `PATCH /church-requests/:id`
   `{ action: approve | reject, note? }`.
   - Approve change → `user.church = toChurch`.
   - Approve all-access → `user.allChurchesAccess = true`.
7. `PATCH /users/:id/church-access { allChurchesAccess, church? }`: grant or remove access, or move someone, from the Users page.
8. Push to the user when a request is approved or rejected (`type: 'church_request'`). Also notify the super admin
   of new requests (the admin panel shows a count; email is optional).

**Enforcement**
9. `churchContext.ts`: for a signed-in `GUEST`/`USER` with a saved church and no all-churches access, always use
   their saved church and ignore the header. Read church and access from the database, with a short cache that is
   cleared when they change, because the sign-in token would be out of date.
   No change for church admins, the super admin, API keys or requests with no sign-in (website, old app versions).
10. Close the loopholes:
    - **Sign-in:** if the account has no church, it takes the phone's church.
    - **Sign-out:** the new guest gets the church of the account that was signed in on that phone.
    - **Sign-in to an existing account:** move the guest's data (saved sermons, RSVPs, devotional and verse reads,
      prayer requests) to the account instead of deleting it.

## 2. App

1. **Start-up:** after device-init or sign-in, call `church-access`.
   - Server has a church → use it (skip the picker; covers reinstall).
   - Server has none but the phone has one → save it to the server (current users).
   - Neither → show the picker as today; picking saves it to the server.
2. **Church switching:** "Switch" on More and the church name on Home:
   - All-churches access → the picker as today.
   - Otherwise → a "Change church" sheet:
     - **Guest:** "Create an account to request a change" → Register.
     - **Member:** choose the new church, optional reason, send. Shows "Request pending" (with Cancel) when one is open.
     - Secondary link: "Need access to all churches? Request access" (member only, same rules).
3. **Decision push:** on approval, reload access and switch to the new church. On rejection, show the note.
4. **Guest sign-up popup** after the splash, when a church is chosen and the user is a guest:
   - Text: "Create a free account to keep your saved sermons, devotional progress, prayer requests and event RSVPs if you change phone or reinstall."
   - Buttons: Create account / I have an account / Not now.
   - Shown at most once a day; never on the very first launch (straight after choosing a church). The frequency is easy to change.
   - Opens Register; because registration upgrades the guest, nothing is lost.

## 3. Super admin panel

1. New **Church requests** page (sidebar, with a pending count): tabs Pending / Approved / Rejected, filter by type.
   Each row shows name, email, request type, from → to, reason and date, with Approve / Reject (optional note).
2. **Users** page: show each member's church and an "All churches" badge, with actions Grant / Remove all-churches access
   and Change church.

## 4. Rollout

1. Deploy the backend first. Old app versions keep working: they have no saved church on the server, so nothing is enforced for them.
2. Release the app update. Each phone saves its current church on first run, and the lock starts.
3. Tell the two named users to register and send an "all churches" request, then approve them.

## Limits to tell the client

- **Android guests:** the device id may not survive a reinstall, so they could pick again. Registered members are always held to their church by the server.
- **iPhone guests:** usually held after a reinstall (Keychain), but Apple doesn't guarantee it.
