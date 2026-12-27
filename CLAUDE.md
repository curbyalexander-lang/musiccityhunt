# Photo Hunt (first hunt: Music City Hunt)

A phone web app for GPS and photo hunts. Players go to real places, post a photo or answer a question, and score points on a live map, feed and leaderboard. Organizers build the hunts and can turn a finished hunt into a classroom activity.

**Names:** the app is "Photo Hunt." "Music City Hunt" is its first hunt, set in Nashville. The repo keeps the older name, `musiccityhunt`.

- **First big use:** a conference in Nashville in March 2027. Curby is also building Photo Hunt as a tool for teachers.
- **Live site:** https://curbyalexander-lang.github.io/musiccityhunt/ (GitHub Pages, `main` branch, no build step)
- **Backend:** Firebase Realtime Database, with email and password sign-in
- **Owner:** Curby Alexander. He is not a programmer by trade: explain changes in plain language.

## Before you change anything

1. Start from the current `main`, never from a file saved earlier or attached to a chat.
2. State the plan and any conflicts before coding, unless the fix is small.
3. Change only the files that need it. Don't rewrite or reformat the others.
4. If a change needs new database rules, say so first. Committing `database.rules.json` does **not** update Firebase. Curby has to paste it into Firebase (Realtime Database → Rules) and publish it. The two copies matched on 2026-12-27; keep them identical.
5. Players may be out on a hunt. Don't commit during a live event unless Curby asks.

## Files

The `js/` files are plain scripts that share one global scope. They are not modules, so names must be unique across files, and `index.html` must load them in its current order, with `main.js` last.

| File | What it does |
|---|---|
| `index.html` | Every screen, plus the list of scripts |
| `js/config.js` | Firebase settings, owner email, app name, the built-in Nashville hunt |
| `js/helpers.js` | Shared helpers, app state, stop rules, hunt types |
| `js/firebase-auth.js` | Start-up, sign-in, hunt list |
| `js/play.js` | Opening a hunt, join codes, public page, GPS, practice mode, scoring |
| `js/hunt-types.js` | Find as many, and Picture Charades |
| `js/teams.js` | Teams, team scoring, team tools for organizers |
| `js/map.js` | Map and photo thumbnails |
| `js/posting.js` | Posting photos, code words, questions, account panel |
| `js/organizer.js` | Organizer tools, hunt editor, stop editor |
| `js/activity.js` | Export activity: Photo patterns, printing, student links |
| `js/activity-geo.js` | Map activities: Where / Why There / Why Does It Matter, Best route, Site a new stop |
| `js/demo.js` | Demo mode: a stand-in for Firebase, with sample hunts |
| `database.rules.json` | Copy of the database security rules |

`css/leaflet.css` belongs to the map library (Leaflet 1.9.4). Don't edit it.

## Web address options

| Address | What it opens |
|---|---|
| `?game=ID` | One hunt |
| `?watch=ID` | Public map, feed and leaderboard, no sign-in. Works only if the organizer made the hunt public. |
| `?activity=ID` | A student activity, no sign-in |
| `?demo` | The whole app with sample data, saved only in that browser |
| `?test` | Real sign-in and hunts, but posts go to a separate practice area and location can be faked |

## Where data lives

| Path | Holds |
|---|---|
| `gameMeta/HUNT` | Settings: name, type, open or closed, public, hidden, locked, teams |
| `gameStops/HUNT` | Stops, things to find, or charades topics. All three types use this path. |
| `games/HUNT/live` or `/sandbox` | `posts`, `claims`, `photos`, `thumbs`, `guesses`, `roster`. `sandbox` is for `?test`. |
| `gameCodes/`, `gameMembers/` | Join codes, and who has joined a locked hunt |
| `activities/`, `gameActivities/` | Student activities, and each hunt's list of them |
| `users/`, `usernames/`, `organizers/` | Player names, and who may make hunts |

## Rules that must not break

- **Existing hunts, posts and student links must keep working.** Don't rename or remove hunt types, stop types or saved fields. Give new fields a safe default.
- **New settings must be added to the save code.** The hunt editor saves a fixed list of fields and drops the rest. Add a new setting to both `saveEditor()` and `saveItemsHunt()` if it applies to all hunts, and a new stop setting to the stop list in `saveEditor()`.
- **The owner's email appears in two places:** `js/config.js` and `database.rules.json`. They must match.
- **Data and rules change together.** If the app saves something new, check that `database.rules.json` allows it. Demo mode has no rules, so it won't catch this.
- **Demo mode must keep up.** If the app uses a new Firebase feature, add it to the stand-in in `demo.js`.
- **Protect the people in the photos.** Photos can show faces, and posts save exact locations. The public page is off unless the organizer turns it on. Without a join code, anyone who signs in can open a hunt and see its photos. Student activities leave usernames off by default and never show a photo's exact location. Don't loosen any of this without Curby's approval.
- **Escape anything a person typed** with `esc()` before putting it in HTML.
- **Keep photos small.** They're saved in the database, so keep the size limits in `posting.js` and the rules.
- **Phones first.** Players use it one-handed, outdoors, sometimes with a weak signal. Location works only on https pages.
- **This repo is public.** Commit no join codes, player photos, email lists or database exports. The Firebase settings in `config.js` are meant to be public. The database rules are what protect the data.

## Design decisions

- Three hunt types: Scavenger hunt, Find as many, and Picture Charades. A hunt's type can't change after it's created.
- Stops unlock by location, by location or a code word, or on the honor system.
- A location reading unlocks stops for 2 minutes. The app asks the phone for a new one after 45 seconds of quiet.
- A post that's slow to send keeps trying while the app stays open, and the player sees a message after 15 seconds. The same post can't be sent twice.
- An open map pop-up stays open when new posts arrive. Those posts appear on the map once it's closed.
- Practice mode lets anyone try three posts from anywhere. Those posts stay on their phone and don't score.
- Teams can be chosen, random or assigned. Team scores can add up everyone's points, count each stop once, or wait until every teammate has posted (scavenger hunts only).
- Teachers can export a hunt on paper or as a student link, for four grade bands. Students don't sign in, and their work stays on their own device.
- The wording for each activity and grade band is at the top of `activity.js` and `activity-geo.js`, where Curby can edit it.
- Plain HTML, CSS and JavaScript. No framework and no build step.

## Every release

1. Change every `?v=` tag in `index.html` to a new value, using the date plus a letter (such as `20261227a`). All of them should match.
2. If `database.rules.json` changed, give Curby the full rules to paste and publish. Work out with him which goes first, the rules or the app.
3. Commit all the changed files together.

## Done means

Test in **demo mode** over http with `?demo`, so real hunts aren't touched.

- [ ] No console errors, and all four sample hunts open on every tab
- [ ] A post near the home base scores points, and a stop far away stays locked
- [ ] In Organizer tools, a hunt opens, saves and reopens with nothing lost
- [ ] Export activity works for all four types, on paper and on a device, and a student link opens
- [ ] Layout works at phone width
- [ ] For team or charades changes: play through the changed part in that sample hunt

Demo mode can't test real GPS, Firebase rules or a phone's camera. End with a short checklist for Curby to try on a phone with `?test`: sign in, allow location, take a photo, post it, and check the map and feed.

## Known issues

- None recorded.

## Current stage

- **Last finished:** four fixes for playing on phones: quiet GPS, missed taps, stuck uploads and map pop-ups (Dec 27, 2026)
- **Before that:** team hunts, team scoring and the four classroom activities (Dec 24, 2026)
- **Next:** try a full hunt outdoors on phones before March
- **Later:** _Curby to fill in_

Update this section, "Known issues" and "Design decisions" at the end of every work session.
