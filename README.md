# GR4ALL | ក្រាល​ · GoodRoads4All

Made by **Morn Tithsinara** with team members **Sok Sothearith** and **Sok Steven** (team GoodRoads4All (GR4ALL)). © 2026, all rights reserved. Not to be used, copied or modified without permission (see [LICENSE](LICENSE)).

A front-end prototype for the CamDX Hackathon: citizens in Phnom Penh can utilize safe route guidance from the web-based platform with voice alerts.

គំរូសាកល្បង (ផ្នែកខាងមុខ) សម្រាប់ CamDX Hackathon៖ ប្រជាពលរដ្ឋនៅទីក្រុងភ្នំពេញអាចទទួលបាននូវការប្រាប់ផ្លូវដែលមានសុវត្ថិភាពជាងគេដោយផ្អែកតាមទិន្នន័យនិងព័ត៌មានទាន់ហេតុការណ៍ផ្សេងៗ។

**Live site:** https://nara8559.github.io/indrajal-prototype/

## What is in it

**User side (phone)** `#/c`
- Sign in with a phone number and a 6-digit code (demo: any code works)
- Consent screen: the user must tick the box before any data is collected
- Map of Phnom Penh with potholes (colour = size, number = how many people reported it)
- Report: take a photo **or choose one from the phone** → check the location → pick the size (smaller or bigger than a motorbike tyre) → optional comment → send
- Photo chosen from the phone (panel flow, 11 Dec 2026): if the photo has GPS, the app asks "use this location?"; if not, it asks "use current location" or "pin on the map" (pin = 20 m circle). The app always asks; it never uses the photo's location silently. Presenter mode has two sample photos, one with GPS and one without
- Comments are seen by officials only, not on the public map
- Reports within 20 m of an open pothole are merged (+1) instead of duplicated
- "Sent" screen with the report count and a Telegram share button
- My reports: Sent → Authorities have seen it → Fixed → Verified by you (optional), with before/after photos
- Delete rule: a citizen can delete a report only while it is "Sent". Once an official has seen it, it stays (if an official reopens it, it can be deleted again)
- Account: log out, or withdraw consent: the phone number and not-yet-seen reports are deleted; reports officials already saw are kept without the phone number

**Operator side (laptop or phone)** `#/op`: two roles, chosen at sign-in
- Sign in as **Official** (មន្ត្រីអាជ្ញាធរ) or **Admin** (អ្នកគ្រប់គ្រងប្រព័ន្ធ). Demo: pick a role and press the button
- Dashboard: totals, roads ranked by priority score, heatmap / points map, "how is the score calculated" sheet, "who can do what" sheet
- Official: mark each pothole Seen, then Fixed with an after photo (cannot hide or delete reports)
- Admin: hide a false or privacy-breaking report with a reason, show it again, and read the activity log (cannot change repair status)
- Nobody can delete a citizen's report: hidden reports are kept, the reporter sees the reason, and every action is logged with role and time
- Download all reports as a spreadsheet (CSV)

So there are three roles in total: citizen (end user), official, and admin.

Ranking score (panel proposal, 11 Dec 2026): **RR = (w1·R + w2·S + w3·C + w4·P) × 100**, open potholes only. Each factor is on a fixed 0–1 scale, so a score can be checked by hand:
- R = reporters ÷ 50 (max 1) · S = share of potholes bigger than a tyre · C = road type ÷ 3 (boulevard 1) · P = khan population ÷ 300,000
- Khan population: MEF Open Data Portal, "Population by Commune in 2019" (all 14 khan totals equal the sum of their sangkats). Khan of a pothole: the OpenStreetMap khan outline that contains it (© OpenStreetMap contributors, simplified to about 20 m), in `js/khans.js`. (MEF's own district-boundary page did not load on 12 Dec 2026.)
- Weights are a proposal (0.4 / 0.3 / 0.2 / 0.1) until the team decides. An admin can change them in the formula sheet (saved on that device and logged).

## Live weather (MEF DataEF)

The map and the official dashboard show the current Phnom Penh weather from the MEF DataEF public API (`https://data.mef.gov.kh/api/v1/realtime-api/weather`, no key, data from WeatherAPI.com). When it rains, citizens are warned that potholes may be hidden under water, and officials are advised to send a caution alert (input for AI ②). If the API does not answer within 6 seconds, the weather is simply not shown.

## CamDX Hackathon sandbox data

`js/camdx.js` is a snapshot of the organisers' **sandbox** API (synthetic, read-only data frozen on 2 Dec 2026; not live CamDX): MPWT pothole and other incidents, public road alerts and roads.
- Citizens: a "road alerts" button on the map lists MPWT alerts that were active on 2 Dec 2026.
- Officials: a CamDX card on the dashboard (MPWT potholes by status, active alerts), and on each pothole a "format for the ministry" sheet that shows our report as an MPWT `Incident` (size → severity, status → REPORTED / VERIFIED / RESOLVED / REJECTED). Nothing is sent.
- Refresh the snapshot: `CAMDX_TOKEN=... python tools/fetch_camdx.py` (PowerShell: `$env:CAMDX_TOKEN = "..."`).
- **Never put the token in the website or in Git.** The site is public, so anyone could read it. The script reads it from an environment variable and writes only the data.

## Demo tips

- Open `https://nara8559.github.io/indrajal-prototype/?demo=1` before presenting. It resets the example data, logs out, and fixes the location on Street 271 next to a pothole with 11 reports, so the "+1 → 12 people" moment always works indoors. A "use sample photo" button also appears.
- `?demo=0` switches back to real GPS and keeps the data already on the device.
- Both sides share data only inside the same browser on the same device (no backend yet). Open the operator side in a second tab of the same browser to see changes reach "My reports".
- The landing page has a "reset example data" link at the bottom.

## Technical notes

- Plain HTML, CSS and JavaScript. No build step, no backend. Hosted on GitHub Pages from the `gh-pages` branch.
- Data is stored in the browser's `localStorage`. Photos are shrunk on the phone to about 720 px before saving.
- All on-screen text is in `js/strings.js` (Khmer only for phase 1), so a native speaker can fix wording in one place.
- Example data (66 potholes on 13 roads, plus 2 reports hidden by an admin) is in `js/data.js`. Road lines are simplified centrelines from OpenStreetMap. Pothole pictures in `assets/photos` are drawn illustrations, not real photos.
- Map: [Leaflet](https://leafletjs.com) 1.9.4 and Leaflet.heat (bundled in `vendor/`), tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

## Editing the wording yourselves

All on-screen text lives in one file: `js/strings.js`. To change a word or sentence:

0. First, Nara adds Sok Sothearith and Sok Steven as collaborators (the repository's Settings → Collaborators → Add people) and they accept the invitation. Without this, the pencil button only offers to fork the repository and open a pull request that Nara must merge.
1. Open the repository on GitHub, go to `js/strings.js` (branch `gh-pages`) and press the pencil (Edit) button.
2. Change only the Khmer text between the quotes `'...'`. Keep the quotes, commas and `${...}` parts exactly as they are.
3. Press "Commit changes". GitHub Pages updates the live site in about a minute.
4. The Netlify copy does not update by itself: rebuild the upload folder and drag it to Netlify again (or connect the Netlify site to this repository so it deploys on every commit).

## Not built yet (phase 2)

Real backend and database, real SMS codes, shared data across phones, notifications, AI pothole detection, English language option, contractor data and CamDX data exchange.

## License

© 2026 GR4ALL. All rights reserved. This project may not be used, copied, modified or distributed without prior written permission from Morn Tithsinara. Third-party parts (Leaflet, Leaflet.heat, OpenStreetMap data, Kantumruy Pro font) keep their own licences. See [LICENSE](LICENSE).

## Round 4 (12 Dec 2026): dashboard, defect type, photo date, road authority

- **Report:** type of damage (ផ្លូវគ្រលុក / ផ្លូវផុសឡើង / ផ្លូវទឹករលក / ទឹកដក់ក្នុងផ្លូវ), then size.
  - Camera reports fill in the date and time automatically.
  - Gallery reports ask for the day the photo was taken. The date is pre-filled from the photo (EXIF DateTimeOriginal) when present, and a future date is refused.
- **Who is responsible:** every report shows the authority that looks after the road.
  - The data is `js/roads_auth.js`, built by `tools/build_auth.py` from the team's road-authority layer (OpenStreetMap roads; Law on Roads 2014).
  - An MPWT or MRD road within 20 m gives that ministry. Otherwise the road belongs to Phnom Penh Capital Hall, through the office of the khan the point is in (14 khans).
- **Dashboard tab (`#/c/dash`, public):** all cases by status, and unresolved cases by authority with a list per khan office. The province picker currently has data for Phnom Penh only.
- **New status "in progress":** sent, then seen, then in progress, then fixed, then confirmed by the reporter.
- **Report without an account:** no phone number is kept. The report still counts, but the reporter gets no updates.
- SEED_V 6 adds sample potholes on NR6 and NR1 (MPWT) and one rural road (MRD). Assets are at `?v=9`.


## Round 5 (13 Dec 2026): trip planner (mock)
- "ដំណើរ" button on the citizen map opens a trip planner: Canon Rifle Roundabout → Sokha Hotel (swap button reverses it).
- Tabs are now Map / Report (camera, gallery, sample) / Dashboard / Account; "My reports" is a button inside Account. The map has no report button, so it is clear. The trip planner starts with two drop-down lists (start, destination) with a swap button, then "ស្វែងរកផ្លូវ" shows the routes (assets `?v=12`).
- 3 route options (real OpenStreetMap road lines in `js/trip_routes.js`, made by `tools/build_trip.py`), each with mock alerts from several sources (traffic police, MPWT, citizen reports, weather): accident, construction, potholes, flood, slow traffic.
- "Start" drives a car icon along the chosen route with live ETA, alert banners, pause and 1x/2x/4x speed. Code: `js/trip.js` (assets `?v=10`).
- Voice guidance in Khmer: 19 pre-recorded clips in `audio/trip/` (Microsoft neural voice Sreymom, made by `tools/build_trip_voice.py`), so it works on any device: far warning, "slow down" warning, all-clear, arrival. The car slows near each alert and a live speed readout shows it. Speaker button mutes. The accident alert is an accident-prone zone based on past data.
