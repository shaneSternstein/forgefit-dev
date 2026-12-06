# ForgeFit — source structure

This is the readable source behind `index.html`. `index.html` is the single
built file that actually gets deployed to GitHub Pages — it's generated from
everything in `src/` via esbuild and should not be hand-edited.

## Layout

```
src/
  theme.js                    Color palette, category colors
  constants.js                Program defaults: phases, exercise library,
                               cardio activity types, equipment, weekdays
  utils.js                    Date/week/phase math, localStorage helpers
  stats.js                    Progress-tab stat computations (streaks,
                               cardio buckets, exercise history)
  components/
    ui.jsx                    Icon, Badge, PrimaryButton, Card, Label,
                               Divider, DurationInput, StatRow
    log/                        v14 Log tab pieces (see v14 below)
    SettingsModal.jsx
    Onboarding.jsx
    ExercisePicker.jsx         + ExerciseListItem
    ExerciseEditorModal.jsx
    DayEditorModal.jsx
    WeekDayPickerModal.jsx
    CalCard.jsx                Progress-tab calendar
    CardioCard.jsx             Progress-tab cardio distance chart
    StatsCard.jsx               Progress-tab stats row
  screens/
    LogScreen.jsx               v14 workout screen (replaces Home and Sessions)
    ProgramEditor.jsx           Full program/routine editor (biggest file)
    ProgramScreen.jsx
    ProgressScreen.jsx
  App.jsx                      Root component, tab navigation, top-level state
  main.jsx                     Entry point — mounts <App /> to #root
```

## Workflow

Same as before: describe a change, review the diff, test on `forgefit-dev`
GitHub Pages, promote to production when happy. The only difference is edits
now happen in `src/*.jsx` files instead of directly in minified `index.html`.
Claude rebuilds `index.html` from source and hands back both.

## What changed in this cleanup pass (July 2026)

- Converted from a single 145KB minified/bundled file into this source tree
- Renamed all identifiers from minified names (`fy`, `isRt`, `Xg`...) to
  meaningful ones (`ProgramEditor`, `isRoutineMode`, `resolveExercises`...)
- Converted compiled `createElement(...)` calls back to real JSX
- Removed 4 confirmed-dead exports that had zero references anywhere in the
  app: the old Peloton-style cardio type list, an unused background-tint
  map, an unused `> week 12` checker, and an unused routine-builder function
  (superseded by a newer one that's still in use)
- Verified byte-for-byte equivalent compiled output before/after the
  rename + JSX conversion (round-tripped back through esbuild and diffed
  against the pre-conversion version — zero differences)
- Confirmed the rebuilt app behaves identically to the original via
  automated browser testing across Home, Program, Sessions, and Progress

No behavior changed. This was a structural cleanup only.

## v10 additions (muscle balance)
    src/balance.js                  plan/actual weighted-set math (ffBalance, ffPeriodRange)
    src/muscleWeights.js            GENERATED from data/forgefit-muscle-weights.xlsx via tools/build-muscle-weights.py
    src/components/Radar.jsx        reusable radar SVG
    src/components/BalanceCard.jsx  Progress card (radar, group list, period chips)
    src/components/BalanceDrill.jsx per-group drill-down
    data/                           approved muscle weight table (xlsx)
    tools/build-muscle-weights.py   xlsx -> src/muscleWeights.js
    tests/                          balance.test.js (math) and progress.e2e.py (Playwright on built index.html)
    docs/                           tappable wireframe of the full design (open in a browser)
    import-draft/                   free-exercise-db importer, tested on a sample only (not wired in)
    CONTINUE-v11.md                 handoff for the next iteration

## v11 additions (focus)
- `src/focus.js` (presets, dials, shares, comparisons), `src/components/FocusView.jsx` (Program editor Focus tab), `src/components/MusclesToday.jsx` (Sessions card), `ffDayMuscles` and the optional `range` argument in `src/balance.js`.
- Tests: `tests/focus.test.js`, `tests/program-focus.e2e.py`.

## v12 additions (recommendations)
- `src/recommend.js` (ranking, day types, equipment, `applyRecActions`), `src/components/RecommendPanel.jsx`, Equipment section in `SettingsModal.jsx`.
- Tests: `tests/recommend.test.js`, `tests/recommend.e2e.py`.

## v13 additions (library import, target groups)
- `src/library.js` (merged library, canonical names, equipment), `src/importedLibrary.js` (generated), `tools/` (importer, source data, review CSV).
- Tests: `tests/library.test.js`, `tests/library.e2e.py`.

## v14 additions (Log tab)
- Tabs are Log, Program, Progress; the app opens on Log. `HomeScreen`, `SessionsScreen` and `MusclesToday` are gone (their content moves in v15/v16; the muscles line is in the recap).
- `src/log.js` pure logic (timed/carry kinds from the rep target, last performance, ghost numbers, progression hint, weight jump, PRs/volume, swap candidates, day plan). `src/screens/LogScreen.jsx`. `src/components/log/`: `SetRow` (check, swipe-delete), `Docks` (rest and hold docks), `Sheets` (exercise menu, swap, jump, history, note, set menu), `CardioSheet`, `Recap` (recap sheet and the minimal workout page), `RestDay`, `Sheet`.
- `isWorkSet` (utils.js): a done set that is not a warm-up; used by stats, balance and Progress so warm-ups never count.
- Rest timer lives in `App.jsx` as an end-time clock; optional Screen Wake Lock setting.
- Tests: `tests/log.test.js` (logic), `tests/log.e2e.py` (Playwright, mocked clock). `tests/program-focus.e2e.py` now checks the Log tab.
- v14.1: measured dock height, Rest button, Remove from today/program, Set all weights, clearer hint card plus trend marks, week arrows + Today chip (see HANDOFF.md).
- v15 (part 1): Program board, day sheet, scope toast + Undo, All weeks, menu. `src/program.js`, `src/screens/ProgramScreen.jsx`, `src/components/program/`. The old editor stays behind the menu until v15.1.
- v15.1: Balance sheet, Focus sheet, countdown beeps for rest and hold timers (see HANDOFF.md). The old Focus tab is removed from the editor.
- v15.2: Back/close on Balance and Focus, day picker on Add, all light groups named, simpler Focus sheet, rest custom field starts at 30 s.
- v15.3: Shape program page with Plan, Focus and Balance tabs (replaces the nested sheets).
- v15.4: balance ribbon on the Plan tab (live), day sheet and Program board.
- v15.5: exercise picker filters use the ten Balance groups.
- v15.6: Balance in weekly sets vs aim ranges, per-muscle Fix cards that edit the Plan draft, radar shown by default in Focus.
- v15.7: Fix opens the Balance list, Trim for Above muscles, muscles shown per exercise in Plan, session note lists every heavy muscle.
- v15.8: per-muscle aim ranges, editable in Focus.
- v15.9: Saved programs (favorites, automatic copies, preview, load).
- v15.10: First-time setup wizard (equipment first, then goal, focus, days, preview; custom equipment), "Run setup again", ?fresh=1 test mode. Backup & export: daily welcome card, weekly file backup (folder or share sheet), daily in-browser snapshots, import with undo, CSV and program exports.
  Also: strength rep tiers, optional cardio (wizard step, several activities per day, minutes view), focus-aware generator.

## v16 Progress
Overview (consistency, streaks with pause, milestones, projected week balance, recent PRs), Strength (est. max, PR, pace per exercise), Cardio (weekly bars, 150 min target and projection), History (calendar + list; tap opens the workout page).
