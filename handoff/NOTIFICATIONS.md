# NOTIFICATIONS.md — deadline reminders for university students

Built 2026-12-12 on the founder's instruction ("a layer on the CGPA app that sends notifications to uni students").
Status tags as in INVARIANTS.md. This file does not change INVARIANTS.md or DECISIONS.md; entries proposed for them are listed at the end.

## 1. What it does

1. A student opens **Deadlines** (`/deadlines`, by the Deadlines pill, the chat bar and Settings).
2. The page shows upcoming scholarship, fellowship and internship deadlines that Nigerians can apply for, soonest first, each with its official link and a WhatsApp share link.
3. **Reminders** are off until the student taps *Turn on*. Then the phone shows a notification 30, 7 and 1 day before each deadline that matches the levels the student picked, and once when a tracked call opens.
4. **Phone calendar file** (`/feeds/deadlines.ics`): one tap adds every deadline, with alarms 7 days and 1 day before, to the phone's own calendar. This path needs no permission, no installed app, and no data after download.

## 2. How it is built (one source, three readers)

| Piece | File | Kind |
|---|---|---|
| Source of truth (hand-edited) | `opportunities/calendar-2026-27.json` | cold, git |
| Generator, `--check` in CI | `scripts/build-deadline-feed.py` | stdlib Python |
| App feed (12.6 KB) | `static/feeds/deadlines.json` | generated, precached by the service worker |
| Phone calendar | `static/feeds/deadlines.ics` | generated |
| Printable calendar | `opportunities/calendar-2026-27.html` | generated |
| Reminder rules (pure) | `src/lib/notify/schedule.ts` | tested in `tests/notify.test.mjs` |
| Settings store | `src/lib/notify/state.ts` | Cache API entry `notify-state-v1` |
| One check | `src/lib/notify/check.ts` | shared by page and service worker |
| Browser glue | `src/lib/notify/client.ts` | permission, periodic sync |
| Page | `src/routes/deadlines/+page.svelte` | dashboard mode |
| Service worker | `src/service-worker.ts` | `periodicsync` + `notificationclick`; keeps `notify-state-v1` across releases |

Rules applied:
- **Worst network is the baseline (doctrine 2.1).** The feed is a static file in the precache. A check makes no network call. Updating the dates means editing the JSON, running the generator, and shipping a release.
- **Cold in git, warm in the database (2.2).** Dates are cold. Nothing is written to Supabase.
- **No student data leaves the phone.** Level choices and the sent list stay in the browser's Cache API. Nothing about the student is sent to any server (INVARIANTS #7).
- **CGPA relays, does not list (INVARIANTS #10).** No matching, ranking or applying happens here. The page links to official pages.
- **Opt-in.** Permission is asked only from a tap. Turning reminders off unregisters the background check.
- **No flood.** At most 3 notifications per check; the tightest threshold reached fires, looser ones are marked sent; keys for passed deadlines are pruned.
- **Lagos dates.** "Today" is computed at UTC+1.

## 3. Where each delivery path works

| Path | Android Chrome, installed | Android Chrome, tab | iPhone (home-screen app, iOS 16.4+) | iPhone Safari tab | Any phone |
|---|---|---|---|---|---|
| Notification when the app is opened | yes | yes | yes | no | — |
| Notification while the app is closed (Periodic Background Sync) | yes, browser decides the timing (about daily) | no | no | no | — |
| `.ics` calendar alarms | yes | yes | yes | yes | yes |
| WhatsApp share per deadline | yes | yes | yes | yes | yes |

## 4. Not built, on purpose

- **Server push (Web Push with VAPID keys)** would reach closed apps on iPhone too. It needs a subscriptions table (warm data, RLS, deletion on request), a VAPID secret, an Edge Function and a cron job. Supabase is the right tool for it if you want it, but it adds a server to a path that works without one. `[OPEN]` Founder decides whether push is worth that cost.
- **SMS** costs money per message. `[OPEN]`

## 5. Open items

1. `[OPEN]` Who updates `opportunities/calendar-2026-27.json` and how often. Suggested: on the 1st and 15th of each month, by the iman agent; every change runs the generator.
2. `[OPEN]` When the sister app (Diplomax) has its own repository, the JSON moves there and CGPA copies the generated feed in at build time. Until then it lives here.
3. `[OPEN]` All visible wording on `/deadlines` and in the notification text is a placeholder (`COPY: IMAN`).
4. `[OPEN]` "Agbami 17 Jan 2027", "PTDF 27 Feb 2027", "MTN 31 May 2027" and others tagged *Expected from pattern* are projections from the last cycle, not announced dates. The page shows the tag; the notification text does not. Decide whether expected dates should notify at all.

## 6. Proposed entries for DECISIONS.md / INVARIANTS.md (founder or manchi to accept)

- `[PROPOSED]` Deadline reminders are opt-in, device-local, and never require the network or the database.
- `[PROPOSED]` CGPA may relay a static, dated list of opportunities with links to official pages. This does not breach INVARIANTS #10, because nothing is listed, matched or applied for inside CGPA.
