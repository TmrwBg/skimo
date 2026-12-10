# Skimo Training (PWA) v1.2.0

Your rules-based uphill hybrid training engine as an app on your phone's home screen.
It works offline, keeps everything on the phone, and every number cites the rule behind it.
Tap any blue id (for example `J8`, `R22` or `HA-T2`) to see the rule, its source and the verbatim quote.

## Install (GitHub Pages, same as the old app)

1. Create a GitHub repository. Pages on a free account needs it to be **public**.
2. Upload **everything in this folder** to the root of the repository, keeping the `engine/` and `lib/` folders. Commit.
3. Go to *Settings → Pages → Deploy from a branch*, choose `main` and `/ (root)`, then save.
4. Open the Pages URL in **Safari** (iPhone) or **Chrome** (Android) and choose **Add to Home Screen**.
5. Open it once from the home-screen icon while you have signal. From then on it works offline.

The app needs only these files: `index.html app.js app.css sw.js manifest.webmanifest icon-*.png engine/ lib/`.
`test/` and `tools/` are for development. Leave them out if you don't want them public.
The sample backup in `tools/` contains your maxes and AeT.

To try it on a computer, run `python3 -m http.server 8000` in this folder and open http://localhost:8000.
Offline mode needs HTTPS or localhost.

## First run

1. **Import backup file** (or **Paste backup**) and choose `skimo-backup-2026-12-10.json` from your old app.
   This carries over your maxes, AeT, weekly minutes, training days, focuses, pull-up assistance, all marked shifts,
   and the old cycles' sessions, notes and markings. Old sessions, notes and markings appear under History.
2. Check **Setup**: focuses, training days, lifting days, maxes.
3. **Start cycle** on a Monday. Cycle numbering continues from the old app, so the first new cycle is cycle 3.

## Daily use

- **Week bar**: shows 8 weeks, with bar height for endurance minutes, dashed bars for recovery weeks, and an orange top for weeks with ME. The day tabs show dates, and a dot means the day is logged.
- **Strength**: tick sets, tap the load to change it (`52,5` or `52.5`), then rate the lift:
  **Had more / On target / Grindy / Missed reps**. Recovery weeks are never rated.
  The load is locked once you tick a set.
- **Endurance**: enter minutes, distance (km), incline (%), vertical, HR, and foot or bike.
  Distance and incline take decimals with a comma or a point. Vertical fills itself from distance × incline × 10,
  and you can overwrite it.
- **How was the day?**: Tired, Poor sleep, Sore, Illness, Travel, High stress, Underfed, Altitude, morning HR and a note.
  These are annotation only and never change the plan (J12).

## Switching exercises (J14, HA-T8)

Tap **Swap** under any lift. You can pick another exercise of the same movement or add your own, then choose **Just today** or
**From now on**. Sets, reps, RPE and the week's percentage stay the plan's. A swapped exercise keeps its own load. The first
time you use it, you work up to the prescribed RPE, type the load and tick your sets, and that load seeds the exercise.
After that, recalibration (J13) updates it like any other lift. Choosing the "(plan)" exercise swaps back to the original.
Your old app's cable row is imported as a standing swap for the barbell row, with its 42,4 kg max.
Viada, p.199: "nearly any basic lifts can be substituted here, as long as the general 'higher intensity early in the
week and lower intensity later in the week' concept is maintained."

## 24h shifts (J8–J11)

On the day a shift **starts**, tap **Mark 24h shift starting this day**. The week rearranges:

| Day | Allowed |
|---|---|
| Shift day | one strength session in the morning, nothing else (J8) |
| Day after | an optional 20–30 min recovery walk only (J9) |
| Day before | strength or easy endurance; no ME, Z3/Z4, sprints or long (J10) |

Displaced sessions move in this priority: Strength A, Strength B, hard sessions, long, easy.
The lifts stay ≥48 h apart (96 h preferred), and hard sessions stay ≥72 h apart.
Displaced easy minutes come back as **optional** sessions.
Past and logged days never move. Loads never change.
The week notes say what moved and why. Shifts are stored by date, so a Sunday shift makes Monday a recovery day,
and you can mark future shifts as soon as your rota is out.

## Start loads for each block (J13: your decision, 10 Dec, Strength Made Simple p.29)

There is no max formula. The old app's `load × (1 + (reps + RIR)/30)` had no source, and The Hybrid Athlete (p.136) advises
endurance athletes against max calculators. Instead, at week 5, at week 8, or any time with **Setup → Recalibrate now**, the app
proposes each lift's **start load** for the next block. This is the load of your latest set prescribed at **RPE 7**
(week 1 or 5) that you rated **On target**. SMS p.29 says to "start your accumulation phases with weights that land you in your
target rep range at an RPE 7 for the first week".
If you rated that set "Had more", the app flags it as light; "Grindy" or "Missed" are flagged as heavy. You can edit every number.
On Apply, the estimated max is set so that week 1 prescribes exactly that load (week-1 load ÷ week-1 percentage, using the engine's
percentage table, R1). The cycle is then rebuilt. Deloads never count, and logged sessions keep what you lifted.

## Restart, rebuild, next cycle (Setup)

- **Restart from a week**: choose week N and a Monday. Week N then starts on that Monday, and your logs keep their real dates.
- **Rebuild this cycle**: applies Setup changes. If you have already logged sessions, the plan of past weeks changes, but your logs stay.
- **Finish cycle**: enter a retested AeT/LT and the weeks off. The engine plans the next cycle from where this one ended (J6, P1, P11, M2).

## Your data

Everything lives on the phone in IndexedDB. There is no account and no sync. Tap **Back up my data** every couple of weeks
and keep the file in Files or iCloud Drive. **Restore / import file** accepts both this app's backups and the old app's backups.

## Offline and updates

`sw.js` stores every app file on the first open. On each open it asks the host for a newer version but waits at
most 3 seconds. No signal, the host being down, or an error page means the stored copy opens. The header shows **Offline**.
To update: replace the files in the repository, run `node tools/build-sw.mjs` first if you changed any file (this gives the
cache a new name), then open the app twice with signal.

## Development

```
npm test                      # 44 tests: 35 engine + 9 app (shifts, decimals, import, recalibration, restart)
node tools/sync-rules.mjs     # after editing engine/rules.json
node tools/build-sw.mjs       # after changing any app file, before uploading
```

The engine is v0.5 from the "Build rules-based training engine" thread. It has two changes. `rules.js` reads
`rules-data.js` (generated from `rules.json`) so it runs in the browser. Rules J8–J13 were added, all with source "John".
