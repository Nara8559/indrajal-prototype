# Indrajal · ស្រួលប្រើ ស្រួលមើល

Made by **Morn Tithsinara**. © 2026, all rights reserved. Not to be used, copied or modified without permission (see [LICENSE](LICENSE)).

A front-end prototype for the CamDX Hackathon: citizens in Phnom Penh report potholes from their phone, and the city sees which roads to fix first.

គំរូសាកល្បង (ផ្នែកខាងមុខ) សម្រាប់ CamDX Hackathon៖ ប្រជាពលរដ្ឋភ្នំពេញរាយការណ៍រណ្ដៅពីទូរស័ព្ទ ហើយអាជ្ញាធរឃើញផ្លូវដែលត្រូវជួសជុលមុនគេ។

**Live site:** https://nara8559.github.io/indrajal-prototype/

## What is in it

**User side (phone)** `#/c`
- Sign in with a phone number and a 6-digit code (demo: any code works)
- Consent screen: the user must tick the box before any data is collected
- Map of Phnom Penh with potholes (colour = severity, number = how many people reported it)
- Report in 3 choices: take a photo → check the location → tap how bad it is
- Reports within 20 m of an open pothole are merged (+1) instead of duplicated
- "Sent" screen with the report count and a Telegram share button
- My reports: Sent → Authorities have seen it → Fixed, with before/after photos
- Account: log out, or withdraw consent and delete my data

**Operator side (laptop or phone)** `#/op`
- Sign in (demo: press the button)
- Dashboard: totals, roads ranked by priority score, heatmap / points map
- Road detail: mark each pothole Seen, then Fixed with an after photo
- Download all reports as a spreadsheet (CSV)

Score = sum(reporters × severity weight) × road weight. Severity: small 1, medium 2, dangerous 3. Road: small street 1, secondary 2, boulevard 3. Fixed potholes are not counted.

## Demo tips

- Open `https://nara8559.github.io/indrajal-prototype/?demo=1` before presenting. It resets the example data, logs out, and fixes the location on Street 271 next to a pothole with 11 reports, so the "+1 → 12 people" moment always works indoors. A "use sample photo" button also appears.
- `?demo=0` switches back to real GPS and keeps the data already on the device.
- Both sides share data only inside the same browser on the same device (no backend yet). Open the operator side in a second tab of the same browser to see changes reach "My reports".
- The landing page has a "reset example data" link at the bottom.

## Technical notes

- Plain HTML, CSS and JavaScript. No build step, no backend. Hosted on GitHub Pages from the `gh-pages` branch.
- Data is stored in the browser's `localStorage`. Photos are shrunk on the phone to about 720 px before saving.
- All on-screen text is in `js/strings.js` (Khmer only for phase 1), so a native speaker can fix wording in one place.
- Example data (66 potholes on 13 roads) is in `js/data.js`. Road lines are simplified centrelines from OpenStreetMap. Pothole pictures in `assets/photos` are drawn illustrations, not real photos.
- Map: [Leaflet](https://leafletjs.com) 1.9.4 and Leaflet.heat (bundled in `vendor/`), tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

## Not built yet (phase 2)

Real backend and database, real SMS codes, shared data across phones, notifications, AI pothole detection, English language option, contractor data and CamDX data exchange.

## License

© 2026 Morn Tithsinara. All rights reserved. This project may not be used, copied, modified or distributed without prior written permission from Morn Tithsinara. Third-party parts (Leaflet, Leaflet.heat, OpenStreetMap data, Kantumruy Pro font) keep their own licences. See [LICENSE](LICENSE).
