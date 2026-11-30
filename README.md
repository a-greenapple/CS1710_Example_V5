# Barometer design example: people, landmarks, page navigator

A standalone example for the team, before anything changes in V4. Double-click `index.html`, or serve the folder
with `python3 -m http.server` and open http://localhost:8000. Everything it needs is in this folder.

## What it shows

1. **The people (opening).** 100 line-drawn people in front of the chosen country's landmark. The share who have
   thought about emigrating (Q104) turn orange and walk out of the frame, leaving a dashed outline. Pick a country on
   the strip or switch to ages 50+, and only the difference walks out or walks back in. Hover anyone in the crowd.
2. **The big map.** Wider and taller than any chart. Each country has a badge with its landmark, filled to its share.
   Walking figures (1 figure = 2 in 100 people) replace the dots. Hover a badge or a country for all its numbers;
   click to pin. Western Sahara is drawn separately (neutral, dashed), because Natural Earth's Morocco outline covers it.
3. **Landmark barometer.** Each landmark fills from the bottom to the share and the skyline re-sorts when you switch.
4. **Page navigator** on the right: small buttons, hover for the page name and what it shows, click to jump;
   scrolling keeps it in step. The up and down arrows go one page at a time.

## Files

```
index.html          the four pages and the navigator
css/style.css       team colours, the walking animation, landmark fills
js/data.js          numbers copied from data/country_summary.csv and data/emigration_by_age.csv
js/landmarks.js     the team's drawings (ink lines + silhouette masks, made from the PNGs) and two placeholder sketches
js/lmfill.js        makeLandmark() / setLandmarkFill(): a landmark that fills up to a share
js/crowd.js         CrowdVis: the opening crowd
js/landmap.js       LandmarkMapVis: the big map with badges and walking figures
js/skyline.js       SkylineVis: the landmark barometer with FLIP re-sorting
js/sidenav.js       SideNav: the right-side page navigator
js/main.js          shared state and wiring
js/geo-embedded.js, js/lib/   map outlines, D3 v7.9.0, topojson-client (same files as V4)
```

Lebanon and Mauritania use placeholder sketches (a cedar and the Chinguetti minaret) until drawings in the same
style are added. Egypt was not surveyed in Wave VIII, so its drawing is not tied to any number.
