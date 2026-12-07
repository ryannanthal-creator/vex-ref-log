# VEX Ref Log

A digital match anomaly log for VEX head referees, inspired by Referee FYI. It lists official events from VEX Events (events.vex.com) automatically, and also works for scrimmages, practice nights and league sessions that aren't listed there.

It is a single `index.html` plus a small `config.js`, a web app manifest, icons and a service worker, with no build step. `relay/worker.js` is an optional Cloudflare Worker for showing official rule wording in the app. Live site: <https://ryannanthal-creator.github.io/vex-ref-log/>

## Features

- **Matches** — alliance-colored match list with violation markers per team; open a match to see each team's history and log Minor, Major, Disabled or Note in one tap. Record Autonomous Bonus and AWP (V5RC / VEX U).
- **Entries** — team, match, outcome, cited rule(s), notes and referee name. Minor and Major entries require a rule number. "Match affecting" flag for Majors.
- **Repeat-Minor warnings** — flags 2+ Minors of the same rule in one match, or the same rule across 3+ matches, as a prompt to check that rule's violation notes.
- **Live match data** — for VEX Events events: field for each match with a remembered field filter, final scores as they're posted (shown large beside each alliance, winner underlined, with a "Red won 84–72" line when you open the match and W/L/T on each team's matches), an **Up next** banner for the next unscored match (on your field), and automatic refresh about every 90 seconds while the event is open, so elimination matches appear on their own after alliance selection.
- **Teams** — per-team totals, entries and scheduled matches; for VEX Events events also organization, location, robot name, grade, division rank and record (WP/AP/SP, or average score for VIQRC) and best skills scores, refreshed every 5 minutes. Sort by team number, rank or most flagged.
- **Event info** — venue, address, dates and event level.
- **Scores for scrimmages** — for events set up by hand, open a match and tap **Enter score**; results show the same way and go into the CSV export.
- **Live sharing** — share an event with a code or invite link; every referee who joins sees each other's entries live, and the app shows who's on the event right now.
- **Elimination time-outs** (V5RC and VEX U, `<GG7>`) — each elimination alliance's one 3-minute time-out: call it from an elimination match or the Elims filter, and every referee sees the same live countdown, with **End early** and **Undo**. Alliances that have lost are marked eliminated. VIQRC has no time-outs, so it's hidden there. Time-outs are included in the CSV export.
- **Log** — filter by outcome, rule, referee or text (accents don't matter); sort by time, team or match; export CSV or a JSON backup; import a backup to merge. Exports download as a file (`<event> <date> ref log.csv` or `.json`); in the iPhone/iPad home-screen app they open the share sheet instead, so you can **Save to Files**, mail or AirDrop them. Where neither works, the app shows the text to copy. The CSV opens cleanly in Excel: the entries table comes first, then autonomous results, time-outs and match results, each under its own title row.
- **Rules** — every rule number in the current Override (V5RC and VEX U) and Level Up (VIQRC) game manuals, checked against the official rules index. Each safety, general, game, scoring and game-specific rule (S, G, GG, SC and SG) has a short **plain-English summary** written for this app, with what happens if it's broken; the summaries are searchable, leave out detail and are not the official text. Tap a rule, on the Rules tab or with **Read** while logging, to see its summary and its **official wording** from the game manual on events.vex.com (shown in the app when the rules relay below is set up, otherwise opened on VEX's site); links to other rules open in place, and **Add to entry** cites it. **Save official rules for offline use** keeps a copy in that browser for gyms without signal. The short descriptions in the list are the app's own and only help you find a rule; the manual's wording isn't stored in this repo. Custom rule codes can be added per event for mid-season manual updates.
- **Setup** — paste a team list and a match schedule (from a spreadsheet or Tournament Manager); commas, tabs or spaces all work.

## On your phone

On phones the tabs sit in a bar along the bottom, the **+ Entry** button floats above it within thumb reach, and the entry form fills the screen with **Save** always visible, even with the keyboard open.

Add it to your home screen to use it like an app: in Safari, tap **Share → Add to Home Screen**; in Chrome on Android, tap **Install app** in the Event tab or the browser menu. Installed, it opens full screen and works with no signal (a service worker in `sw.js` keeps a copy of the app). Whenever you're online it loads the newest version automatically.

## Loading events from VEX Events

Open the event menu (tap the event name at the top). It lists this season's events automatically: happening now, the next 7 days, and the following weeks (from a few days ago through about 10 weeks ahead). Switch between V5RC, VEX U and VIQRC, search by name, city or SKU, and filter by state or region (remembered on the device). Tap an event to load its team list and match schedule; events with several divisions ask which division. Events you already loaded open instead of loading twice. The list is cached on the device for 6 hours; **Refresh list** fetches it again. **Enter a SKU instead** handles anything outside that window.

When no event is open (first use, or after deleting one), the app shows a **Find your event** screen with the same list, a box to join a shared event by code, and a way to set one up by hand.

**Update from VEX Events** in the Event tab pulls the latest teams and schedule later (for example once the schedule is posted, or after alliance selection) without touching logged entries.

- The site uses the VEX Events API token in `config.js` (`eventsToken`), so nobody has to enter one. That token is public: anyone can read it from the site or this repo. To replace it, request a new token at <https://events.vex.com/api/v2/accessRequest/create>, revoke the old one, and update `config.js`. Leave it empty to make each device enter its own.
- A token entered on a device is saved only in that browser's `localStorage`, takes priority over the built-in one, and is never stored in shared events or backups. Tokens are sent only to the VEX Events API (`https://events.vex.com/api/v2`).
- Requests go straight from the browser to VEX Events, so this works when the app is opened from GitHub Pages or as a local file. The claude.ai-hosted copy cannot reach other websites; load the event in a GitHub copy, export a backup, and import it there.
- If VEX Events does not accept requests from web pages, set a relay address under **Advanced** (for example a small serverless function that forwards requests to `https://events.vex.com/api/v2`).

Supported programs: V5RC, VEX U and VIQRC. SKUs look like `VE-V5-26-65904`; older `RE-` SKUs are accepted too.

## Live sharing setup (one time, about 5 minutes)

Live sharing on the GitHub Pages site uses a free Firebase project (Google's hosted database). Until it's set up, the Event tab says so and events stay on each device.

1. Go to <https://console.firebase.google.com>, choose **Create a project**, name it (for example `vex-ref-log`), and skip Google Analytics.
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
3. **Build → Firestore Database → Create database**, pick a location near you, start in **production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules), and **Publish**.
5. **Authentication → Settings → Authorized domains → Add domain:** `ryannanthal-creator.github.io`.
6. **Project settings (gear) → General → Your apps → Web (`</>`)**, register an app (no hosting needed), and copy the `firebaseConfig` object it shows.
7. In `config.js`, replace `firebase: null` with that object, for example `firebase: { apiKey: "…", authDomain: "…", projectId: "…", appId: "…" }`, and commit. The site updates within a couple of minutes.

**If you set sharing up before December 2026, publish the rules again** (step 4) with the current `firestore.rules`. The newer rules let only the referee who shared an event delete it, stop a second referee from restarting a time-out, and limit entry sizes. Until then the app still works under the old rules.

The Firebase web config is designed to be public. Access is controlled by `firestore.rules`: anyone signed in anonymously who knows an event's 8-character code can read and write that event, and nobody can list events, so codes can't be discovered. The free Spark plan (50,000 reads and 20,000 writes a day) is far more than a tournament needs.

**Using it:** open an event, go to the **Event** tab and choose **Share this event**. Send the code or **Copy invite link** to your other referees. They open the link, or choose **Join a shared event** in the event menu and type the code. Everyone's entries appear for everyone within a second or two, work offline, and catch up when the connection returns. **Leave on this device** removes it from one phone; **Delete this event** removes it for everyone.

## Rules relay (optional, about 5 minutes)

events.vex.com doesn't let other websites read its game manual pages, so without help the app opens each rule on VEX's site. The free relay in [`relay/worker.js`](relay/worker.js) fetches one official rule page at a time for this site, so rules show inside the app and **Save official rules for offline use** works. It only relays rule pages from the official manual, only for this site, and stores nothing beyond Cloudflare's short-lived cache.

1. Create a free account at <https://dash.cloudflare.com/sign-up> (no card needed).
2. Open **Workers & Pages → Create → Create Worker** (start from "Hello World"), name it, for example `vex-rules`, and **Deploy**.
3. Click **Edit code**, replace everything with the contents of `relay/worker.js`, and **Deploy** again.
4. Copy the Worker's address, like `https://vex-rules.your-name.workers.dev`, and put it in `config.js` as `rulesRelay: "https://…"`, then commit. The site updates within a couple of minutes.

The free plan allows 100,000 requests a day; a tournament uses a few hundred.

## Storage

- **This device** — saved in the browser's `localStorage`. Works anywhere, including when hosted as a plain static page.
- **Shared live** — events shared with a code, stored in Firebase (see above) and cached on each device for offline use.
- **Shared / Only you** — available when the page runs as a claude.ai artifact, which provides a synced store (`window.claude.use("db")`). Shared events sync live between everyone the page is shared with; people with edit access can log entries.

Without Firebase set up, the GitHub Pages site keeps events on each device; use backup export/import to move logs between devices.

## Running

Open `index.html` in a browser, or serve the folder with any static host.

## Notes

Rule labels are short paraphrases to help find a rule; the official game manual and Q&A govern. Rule numbering reflects the manual updates published through version 2.0; add new or renumbered codes on the Rules tab.
