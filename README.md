# Raven's Workouts (personal PWA)

A home workout tracker for Raven: Session A / B alternating, a beginner effort scale instead of RIR,
and postpartum-friendly progression. It is plain HTML/CSS/JS with no build step, hosted on GitHub Pages.
All data stays on her phone (IndexedDB), with JSON backup and restore.

URL: https://evanang0.github.io/raven-workouts/

## Files
```
js/program.js      THE PROGRAM: sessions, exercises, ladders, rep ranges, rest, texts. Edit this one.
js/progression.js  progression rules (phases, double progression, gap/symptom rules)
js/model.js        links stored sessions to the rules
js/export.js       Copy log / Send to Evan / Copy week / Copy all since
js/figures.js      2-frame stick figures (start → end) per exercise
js/app.js          screens: Home, session flow, summary, History, Settings, Safety
js/timer.js        rest timer, bike/hold timers, beeps
img/               optional photos: img/<exercise id>.jpg replaces the drawing
tests/             npm test (Node): progression rules and log format
```

## Changing the program
Edit `js/program.js`. Keep these rules: no squats, lunges or split squats (a test checks for them),
and keep the effort labels unchanged. Then bump `VERSION` in `sw.js`, commit and push.

## Kettlebells
In the app: Settings → Kettlebells, e.g. `8, 12`. Kettlebells heavier than 6 kg become the next rungs
after the 6 kg dumbbells. Until one is entered, the kettlebell deadlift uses 2 × 6 kg dumbbells.

## Install on her iPhone
Safari → https://evanang0.github.io/raven-workouts/ → Share → Add to Home Screen (Open as Web App on) → Add.
Open it once online. Afterwards it works offline.

## Backup
Settings → Export backup → Save to Files → iCloud Drive. Restore: Settings → Restore from backup.

## Updating
Edit → bump `VERSION` in `sw.js` → commit and push → on the phone, open the app and tap "Reload".
The cache names start with `raven-`, so this app and Evan's (same website) never delete each other's offline copy.
