# ForgeFit handoff (v19)

## RULE: mockup before building (Shane, Dec 7)
- For every revision or new feature, show a mockup (an HTML file in `docs/`, ideally two or three options next to the current version) and get his go-ahead before changing the app.

## RULE: every push to LIVE needs release notes (v19)
- Big releases get picture cards (Shane's standing rule, Dec 9): add `cards: [{ art, h, t, action?, cta? }]` to the RELEASES entry (art: shape | grow | tape | settings, drawn by `WhatsNewArt` from the real figure; `action: 'settings'` makes that card's button open Settings) and keep the plain `items` too. Small releases stay text only. Older unseen plain releases ride along as an "Also new" last page. Test ids: wn-card-N, whats-new-next, whats-new-done (Skip), whats-new-later / whats-new-after.
- Before pushing to the live `forgefit` repo, add an entry at the TOP of `RELEASES` in `src/release.js` (version bumped, date, title, 3 to 6 items with a plain-language heading and one or two sentences saying what changed and where to find it). `APP_VERSION` follows the newest entry, so the build, backups and the crash log all show the same number.
- The first time someone opens the app on a version they have not seen, `WhatsNew` (`src/components/WhatsNew.jsx`) covers the screen with those notes (up to 3 unseen releases, newest first). "Got it" stores `seenVersion` in the meta key (`forgefit:` meta, same place as `lastWelcomeDate`). New installs record the version when onboarding finishes and skip it.
- Automated browsers skip it (`navigator.webdriver`) unless the URL has `#whatsnew`, so e2e tests are unaffected. Test: `node tests/release.test.js`, `python3 tests/stretch.e2e.py`.
- Dev pushes may reuse the entry for the upcoming live version; do not leave it describing something that is not in the build.

## Body measurements and the morphing figure (Dec 9, dev only, off by default)
- What: tape measurements, a front and back anatomy figure that follows them, a timeline, colour modes and a Body tab in Progress (Overview card removed Dec 9). Turned on in Settings > Body measurements (a roll-up group; open state remembered in localStorage `ff-ui-bodyOpen`, not part of backups); nothing shows until then. Mockup: docs/forgefit-body-mockup.html (round 9).
- Figure: `src/body/engine.js`. No build slider. Each tape site sits on a lean / medium / muscular scale (`SCALE`, inches at a reference height, scaled by the person's height; these scales are my estimates, not from a study, so check them against real people). A change at a site is shared across the muscles under it (`SHARE`, or the training split), a width lattice follows the site levels, and each of the 17 muscles is resized about where it attaches and grows the way it really fills out (`SCULPT`, `MSZ`). Waist and hips only change the outline (`OUTLINE_ONLY`). Bust (women) is recorded only. Women's chest is measured under the bust.
- Drawings: `src/body/bodies.json`, pre-converted to absolute segments by `node tools/build-bodies.mjs` from `data/body-anatomy-source.json` (react-native-body-highlighter, MIT, (c) ELABBASSI Hicham; licence text in `src/body/NOTICE.txt`, credit line in Settings). Hands are removed and the head is a plain ellipse. The source art has a thin back of neck, strip forearms and flat knees and feet: redraw later.
- Data: `src/body/data.js`. One key, `body:entries` (so backup, restore and Reset carry it; old backups without it import as empty): `{ 'YYYY-MM-DD': { neck: 15.5, arm: { l, r }, ... } }`, always inches, partial entries allowed, bad values dropped on load. Units follow the weight unit (kg means cm). Settings live in `settings.body` = { on, sex 'm'|'f', height (inches), share 'train'|'typical', exaggerate 1-4, remind }. The timeline carries each site (and each side of a pair) forward from its last reading; a pair draws as two sides only when they differ by 0.5 in or more.
- Training split: `src/body/train.js` reads `ffBalance` over the last 12 weeks, maps its columns to the drawn muscles (`COL_TO_SLUG`), blends 60% training with 40% typical, and falls back to typical under 4 sets. "This week" colour is this week's weighted sets, 10 = full.
- Screens: `src/components/body/` (`BodyScreen` is the Progress > Body tab, shown only when Body is on; `BodyChanges` = biggest changes + trend lines; `MeasureSheet`, `BodyNudge` reminder on Log every 28 days, `Figure`). Past entries are edited or deleted from the Body tab. The split setting reads "How muscle growth is split": From my training / Standard split (stored as share 'train' | 'typical'). Tapping a muscle opens a sheet with the tape change, level word and credited share (always labelled an estimate). Muscles are buttons with names for keyboards and screen readers.
- Look (Dec 9): `Figure.jsx` draws graphite gradient muscles with a sheen overlay, a warm rim-light stroke, a glow on muscles above heat .6, and a real head from `headPath` (engine.js; same box as `headFor`, so nothing moves). Gradient ids come from `useId`. Stage (floor lines, red-to-orange floor spotlight) and gradient mode pills live in `BodyScreen`; the top change number in `BodyChanges` uses the brand gradient text. `HEAT_RAMP` is graphite, deep red, red, orange (growth still reaches full colour at 22 level points; stretching it was offered, not done). Cold muscles now have a url() fill, not a hex. Mockup: docs/forgefit-body-style-mockup.html.
- Where to measure (Dec 9): `src/body/guide.js` holds the TIPS, the per-site steps (GUIDE/howText; women's chest says under the bust) and `tapeFor(sex, site)`, which finds the tape line on the real neutral figure from muscle bounding boxes (so it fits men's and women's). `HowSheet.jsx` (z 340) shows it: cropped figure with the target muscles lit, an orange tape line with end dots, then the steps. A ? beside every row in the Measure sheet opens it; the Measuring tips fold is open the first time (no entries) and folded after; the muscle sheet has a How to measure link. `Figure` takes `tape` and `crop` props.
- Muscles fed by more than one tape (upper back and lats: shoulders and chest) show their level, an "Estimated from your Shoulders and Chest tape and how you train it" line (`muscle-source`) and each tape's change, with no single how-to link. Lats have no tape of their own on purpose (width is hard to measure alone); an optional Back width site was offered and held.
- Arm fix (Dec 9): arm muscles (deltoids, biceps, triceps, forearm) shift sideways by the shoulder-level width only (`ARM` in engine.js), not the torso width beside them. Before, a wide chest or narrow waist with thin arms pushed the arm outward and left it floating away from the shoulder. The figure is an exploded muscle drawing, so lean muscles will still show gaps between pieces; that is the art, not a bug.
- Not in this update: body fat %, wrist/frame size, progress photos, a forearm tape site. Body data is not part of any shared export.
- Tests: `node tests/body.test.js` (paths, levels, shares, entries, timeline, units, reminder, training split) and `python3 tests/body.e2e.py`.

## First-week intro (Dec 7, dev only)
- src/components/Intro.jsx. Five swipeable cards after the setup wizard; card 5 (Add to home screen) only when not opened from the home screen (display-mode standalone / navigator.standalone). iPhone shows Share > Add to Home Screen, other browsers show menu > Install app.
- Cards 1-4 dissolve through real screenshots in intro/*.webp (2.6 s hold, 0.7 s fade, tap to pause, reduced motion shows the last step). Regenerate after Log changes: node build.js && python3 tools/intro-shots.py. Deploy copies intro/ next to index.html.
- Shown when onboarding finishes (meta.introSeen). Not shown in automated browsers unless #intro. Replay: Settings > Replay the intro. Existing users never see it automatically.
- Also in this change: Finish workout uses the button gradient (no longer the day color); the Log backup banner waits until there is a finished workout.
- Tests: tests/intro.e2e.py; nudge.e2e.py seeds a finished workout.

## App icon and manifest (Dec 7, dev only)
- Icon: "Both arms forward". The F from the title font (Fira Sans Black Italic, src/fonts/fira-900i.woff) with both arms cut forward at one shared angle, button gradient (#D61F35 > #F0402F > #FF7A2A) on #0B0B0C.
- Source: icons/icon.py (Dec 8: the swoosh F, a thin swoosh over a slanted stem and arm, subtle bevel on a graphite tile; `python3 icons/icon.py` writes the live set). PNGs: icon-1024, icon-512, icon-192, icon-maskable-512 (mark at 80% for Android masks), apple-touch-icon (180), favicon-32 and favicon.svg (flat, no bevel). The intro's install card draws the same mark flat (`AppIcon` in Intro.jsx). Design history: claude.ai artifact 'App icon directions'.
- manifest.webmanifest (name, standalone, colors, icons) and four link tags in index_template.html. Chrome reports no installability errors.
- Deploy: icons/ and manifest.webmanifest must be copied to the repo root next to index.html.
- Mockups: docs/forgefit-app-icon-final.html and earlier rounds in docs/.
- Service worker: `sw.js` (no caching, fetch passthrough) is registered from main.jsx on http(s) only so Android offers a real install with the manifest icon; deploy must copy sw.js next to index.html.
- Dev vs live icon: `python3 tools/dev-icons.py` builds `icons-dev/` (blue F with a DEV tag) and a manifest named ForgeFit Dev. When syncing to forgefit-dev, copy `icons-dev/*` over `icons/` (manifest.webmanifest too, from icons-dev). Never copy icons-dev to live. Help link renamed to "Getting started guide" (Settings row and info sheets).
- Info icon (dev only, Dec 7): `InfoButton` left of Settings in the top bar (App.jsx), `InfoSheet.jsx` holds `HELP` text per tab (log/program/progress) and a Replay the intro link; test `tests/info.e2e.py`; mockup docs/forgefit-info-sheets-mockup.html. Not built yet: one-time tips (first target, first finished week).

## Targets and progression (v19)
- Log exercise card order: target block (this week, big weight and reps, change tags, chip, reason) > Last week/Last time line > note block > set rows. After the first checked set the target folds to one line. Closed cards show "Target 45 × 10 · +1 rep" or "New · no target yet". Checked sets show a +N/-N rep delta against last time. Checking a set accepts the grey target numbers (no Use button).
- Engine: `nextTarget(ex, last, prog, todayKey)` in `src/log.js` returns `{kind:'up'|'rep'|'repeat', weight, reps, ...}`. Rules: all work sets hit the same reps -> add `step` reps up to the top of the range; one short set or fewer sets than planned -> repeat; top of the range on every set -> add the weight jump and drop to the bottom of the range; reps clamp into the current phase range; 3+ weeks since last time (`GAP_DAYS` 21) -> repeat last time. Pyramids, top set + back-offs and AMRAP are deliberately not modelled yet.
- Settings: `settings.progMode` ('reps' default, 'weight' = same reps add weight, 'none'), `progStep` (1-3), `weightJump`; per exercise `settings.exProg[exId] = {mode, step}` and `settings.exJump`. `progOf(settings, exId)` merges them. `ProgressionSheet` (Sheets.jsx) edits them with a "This exercise only / All exercises" scope.
- Components: `src/components/log/TargetBlock.jsx` (TargetBlock, LastLine, NoteBlock, helpers), `SetRow` takes `repDelta`. Theme additions: `theme.up` (#5FD38D), `theme.warn` (#F0C14B).
- Tests: `node tests/target.test.js`, `python3 tests/target.e2e.py`, `python3 tests/log.e2e.py`.

## Stretches (v19)
- Library: `src/stretchLibrary.js` generated by `node tools/import-stretches.js` from `tools/data/exercises.json` (free-exercise-db, category stretching, Unlicense). Entries `{id, n, g:[muscle groups], k:'d'|'s'|'f' (dynamic, static, foam), side?:1, eq?:1}`. Partner stretches and exercise-ball ones are excluded; `eq` ones (need a bar or support) sort last. Stretch ids are free-exercise-db ids, so How-to reuses `GuideSheet` with `{id: 'fe_' + id}` and photos come from `imageUrl(id, 0)`.
- Logic: `src/stretches.js` (`pickStretches` takes one per muscle group in load order, round-robin, then general fallbacks; `swapFor`, `stretchList` applies the day's swaps and additions, `stepsOf` makes Left/Right steps for one-sided holds, `doseText`, `minutesOf`). Test: `node tests/stretch.test.js`.
- Slots follow the day's load: `slotsFor(groups, count)` shares the stretches by each muscle's planned share (groups are `{name, w}`; a share under ~15% can get none), and `candidates(kind, cfg, group)` prefers stretches whose MAIN muscle (`g[0]`) is that group before ones that only share it (otherwise Shoulder Circles, tagged Back second, took the Back slot on pull days).
- Direction: `hasDir(item)` is true for dynamic moves named "... Circles" without a side. `stepsOf` makes Forward then Backward steps (`dir: true`) with `dirSecs` = half of the dynamic time (min 10 s); the player shows "Forward"/"Backward" and does the 3 s switch between them. The player shows both library photos side by side; "How to" sits in its header.
- Settings `settings.stretch = {warm, cool, auto, dynSecs 20/30/45, holdSecs 20/30/45/60, count 3/4/6, foam}` (defaults in `STRETCH_DEFAULTS`). Sheet: `StretchSettingsSheet`, reached from Program menu > Plan > Stretches and the Settings link on each card. Toggles use the app gradient (`theme.btn`), not green.
- Per-day state in the draft: `draft[date].stretch = { w|c: { done:{id:1}, swap:{origId:newId}, add:[ids], skip:bool } }`. Stretches never count toward volume, balance or the streak, and are not part of the saved session.
- UI: `src/components/log/Stretch.jsx` - `StretchCard` (collapsed by default, count, Play all, rows with check / ? / swap, + Add, Settings, Skip today), `StretchPlayer` (ring timer, Left, 3 s "Switch to right" with vibration, Right; Back/Pause/Next; `Play automatically` off waits for Next; wake lock; photo and ? How-to), `StretchIcon` (flame HEAT ramp for warm-up, snowflake COLD ramp for cool-down; `snow` glyph added to `matIcons.js`).
- Test: `python3 tests/stretch.e2e.py` (the fake clock needs one second per tick: React schedules each countdown step after a render).
- Tests that depend on the weekday are now pinned or computed: `stretch.e2e.py` runs on a fixed Monday (pass a date to try another day: `python3 tests/stretch.e2e.py 2026-12-09`; rest days and some stretch picks differ by weekday), `progress.e2e.py` expects this week's cardio only from Saturday. `guide.e2e.py` closes the exercise menu (backdrop click) before tapping the ? button. All unit and e2e tests pass (Dec 9).


## How-to guides (v18.5)
- Exercise menu on Log and the Progress exercise page have a "How to" sheet: two photos, muscles worked and numbered steps from the public-domain free-exercise-db (Unlicense), loaded from jsDelivr (GitHub raw as fallback) the first time and kept in IndexedDB (`kv` key `guides`, not part of backups). Photos need a connection (the browser caches them).
- `src/guide.js` maps each exercise to a database id: `fe_<id>` exercises directly, same-name hand-written ones by name, and the Levergym or machine moves through `GUIDE_ALIAS` (shown as "Closest match"). Nordic curl, mountain climbers and burpee have no entry. Every sheet has a "Find a video" YouTube search link.
- Program exercises have their own ids (`lever_squat`) while the library uses `lb_lever_squat`; `guideFor` reaches the alias through the name as well.
- The exercise editor has a "Log by" selector (Weight × reps, Bodyweight reps, Time, Distance). The kind is not stored: it is derived from equipment and the reps text (`exerciseKind` in `src/log.js`: "sec" means timed, "ft/m/yd" means distance, Bodyweight equipment means bodyweight), so the selector rewrites those. `tests/editor.e2e.py`.
- Tapping a library exercise in the picker opens the editor prefilled (sets, target, Log by, How to link) and the edited values are what gets added; `ExercisePicker` takes `editFirst={false}` where the caller already opens its own editor (Program editor). The Log card menu has "Edit exercise" (changes today's list only, via `saveTodayList`).
- Tests: `node tests/guide.test.js` (aliases point at real ids) and `python3 tests/guide.e2e.py` (network mocked).
- Deployment: Claude pushes to `forgefit-dev` only. `ForgeFit` (production) is updated only when Shane says so; it is at v18.4.

## v18: new design
Full visual redesign, built as real code (tokens, components), not CSS overrides.
- Tokens in `src/theme.js`: page #0B0B0C, cards #161618 borderless, accent #E0263A (primary buttons use the red-to-orange gradient), gold #F4BF3F only for wins, cardio is neutral (no special color).
- Radii: card 10, button 8, chip 7. Selected chips/segments are white fill, black text. Done sets show a white check.
- Fonts: Fira Sans 400/600/700 (`FF`) for text, Fira Sans Black Italic (`FD`) for titles and big numbers, inlined as base64 by `build.js` (`src/fonts/*.woff`, `/*FONT_CSS*/` in the template). Helpers: `disp`, `dispTitle` in theme.js.
- Icons: solid Material set in `src/matIcons.js`, used via `Icon` / `GradIcon` in `src/components/ui.jsx` (gold trophy/medal, flame that warms with streak). No emoji.
- Balance states: on aim = neutral, above aim = gold up-arrow, below aim = red down-arrow "Below". Red only means below aim or danger.
- Week-tile strip on Log, no wordmark on tab headers (kept on Welcome and first launch), grouped-card Settings with steppers.
- Design reference: `docs/forgefit-v18-all.html` (30 screens).
- `APP_VERSION` is 18.0. All unit tests (`node tests/*.test.js`) and e2e tests (`python3 tests/*.e2e.py`) pass.
- Not yet restyled by hand (only bulk-converted, check visually): `ProgramEditor.jsx` (some leftover tinted backgrounds), a few smaller modals.

## Older notes (v9)

Base is the LIVE ForgeFit site (old theme, NOT Asteria). Ignore any Asteria rebrand notes; I don't want any of it.

Source is `src/`, built with `node build.js` from `index_template.html` into `index.html`
(needs `npm install` for esbuild, or the sandbox esbuild path as a fallback). A first build should
reproduce the committed `index.html` byte for byte.

Workflow: discuss tradeoffs before writing code, test with Playwright, deliver a versioned
`forgefit-vN.html` plus changed source files, and run `node --check` after edits.

## Done in v8/v9
- Progress charts no longer reset on rest-timer ticks (page body was a component defined inside render).
- Onboarding: name, unit, optional body weight, then Program/Routine choice (select + Continue), then week picker. Back buttons on every step.
- Settings: Name and Body Weight fields. Home greeting uses `settings.name` (no name = "Good morning.").
- 1W charts are calendar weeks (Mon-Sun); 1M is 4 whole weeks. Applied to Strength and Cardio cards.
- Farmer's Carry logs Weight | Ft (distance stored in the reps field, pre-filled from last time or the 40 ft target).
- Strength Output is a relative INOL-style score per set (see `ffStrengthScores` in `src/stats.js`):
  load / best estimated 1RM (Epley, up to that day); bodyweight = body weight x per-exercise fraction + added weight;
  planks = seconds / 3 reps; carries = feet / 10 reps; score = reps / (10 x (1 - intensity)).
- Bodyweight rep exercises can be marked done from reps alone (weight box is "+lbs").

## Open
- Confirm v9 loads on the dev site (it once showed "Loading ForgeFit..." - likely the wrong file was committed;
  correct index.html is 360,699 bytes and must not contain `BUNDLE_JS`).
- Old bodyweight entries (body weight typed into the weight box) score too high; old carries (set count in reps) score too low.
- Conversion constants (3 s per rep, 10 ft per rep, bodyweight fractions) are estimates and may need tuning.
- Cardio still uses distance/duration stats.

## New features
[add your list]

## v10 — Muscle Balance (Progress tab)
- New: `src/balance.js` (plan/actual weighted-set math), `src/muscleWeights.js` (generated), `src/components/{Radar,BalanceCard,BalanceDrill}.jsx`; `ProgressScreen.jsx` wires them in.
- Weights come from `data/forgefit-muscle-weights.xlsx`. Edit the sheet, then `python3 tools/build-muscle-weights.py` and rebuild.
- Metric: weighted sets (1.0 main muscle, 0.5 helpers). Plan = program for each day in range (override first, else phase template) using today's program, not a per-week snapshot.
- Custom exercises: resolved by library id, then by name; otherwise a keyword fallback (shown as "approximate"); otherwise reported as not counted.
- Tests: `node tests/balance.test.js` (math) and `python3 tests/progress.e2e.py` (Playwright on the built index.html).
- Not in v10: Focus presets/dials, recommendations, Sessions additions, restyle, free-exercise-db import (tools/ draft is separate).

## v11 — Focus and Muscles today
- Program editor Focus tab (presets, dials, Plan vs Focus radar, gaps, group drill-down); focus stored in `settings:user.focus`, saved with the editor's Save.
- Sessions: collapsed "Muscles today" card. History unchanged.
- Tests: `tests/focus.test.js`, `tests/program-focus.e2e.py` (plus v10 suites).
- Not in v11: recommendations, equipment setting, Sessions tags, restyle, free-exercise-db import.

## v12 — Recommendations and equipment
- Focus tab: Add / Replace / Full routine suggestions that respect push/pull/legs and enabled equipment; applying edits the editor draft (Save to keep).
- Settings: Equipment toggles (`settings:user.equipment`).
- Tests: `tests/recommend.test.js`, `tests/recommend.e2e.py`.
- Next: v13 backup and exports.

## v13 — Target groups and the imported library
- Recommendations: target-group chips; arm-exercise bug from v12 fixed (day type from primary muscle group); Core allowed on any day.
- free-exercise-db import (677 exercises) merged via `src/library.js`; picker uses it; equipment list is 11 types with `equipmentOff` storage.
- Tests: `tests/library.test.js`, `tests/library.e2e.py`; recommend tests extended.
- Next: v14 was re-planned as the Log tab redesign (see below); backup and exports come later.

## UX audit and Program wireframes (no app change)
- `docs/forgefit-ux-wireframe.html`: 20 clickable wireframes (Today v14, Program v15, Progress v16, states). See CONTINUE-v15.md for the audit and the plan.

## Wireframes v4 and color study (no app change)
- `docs/forgefit-ux-wireframe.html` updated (Log tab, Focus radar, flat calendar); `docs/forgefit-color-study.html` compares six palettes. Awaiting Shane's choices. See CONTINUE-v15.md.


## v14 — Log tab (workout screen redesign)
- Tabs Log / Program / Progress, opens on Log. Home and Sessions removed.
- Per set: explicit check; grey last-time numbers (ghost placeholders, stored only on check); warm-up sets (W) excluded from PRs, volume, Strength Output and muscle balance; swipe left or tap the set label to delete; label tap toggles warm-up/working; + Set, + Warm-up.
- Progression hint (all working sets at the top of the rep range -> last weight + jump; missed reps -> repeat; no hint without a numeric range or for holds), tap to fill, never automatic. Jump: Settings default (`weightJump`, 5 lbs / 2.5 kg when unset), per-exercise `exJump` map.
- Docked rest timer (end-time clock, -15/+15/Pause/Skip, "Next: ..." line). Hold dock for timed exercises (any rep target in seconds; seconds stored in `weight` with `hold: true`). Beeps at the band edges use the existing beep volume.
- Exercise menu: Swap (Just today = per-date override; Replace in program = template for the current phase), Skip, History, Weight jump, Move up/down, Add exercise (today), Add note.
- Recap sheet, minimal workout page (from the recap and the rest-day "Last workout"), rest-day screen, Log cardio sheet (same ride fields), empty day state.
- Storage (no migration): sets may carry `warm`, `hold`, `k`; settings `weightJump`, `exJump`, `keepAwake`; saved sessions add `list`, `skipped`, `dur` and richer `prs`; drafts add `startedAt`, `skipped`; today-only swaps/adds/moves write `program:overrides[date].exercises`.
- Tests: `tests/log.test.js`, `tests/log.e2e.py`; `tests/program-focus.e2e.py` updated.
- Not in v14: Program redesign (v15), Progress segments and History (v16), backup/exports, how-to guides, palette work (current palette kept).

## v14.1 — Log tab follow-ups (from Shane's phone test)
- Docks sit flush on the tab bar: App.jsx measures the bar (`tabRef`, ResizeObserver) and passes `dockBottom` to the rest and hold docks (was a fixed 58 px guess that left a gap on Android).
- Rest button in the Log header (`RestSheet`: 1, 1.5, 2, 3, 4, 5 min presets and custom seconds) starts the docked timer with no set checked.
- Remove exercise: `Remove from today` (override list) and `Remove from program` (`removeFromTemplate`, current phase of this day only, confirm sheet that warns about logged sets). An exercise added for today only gets a single `Remove exercise`. `templateHas` decides which to show.
- `Add exercise` moved out of the card menu to a dashed button under the list.
- `Set all weights` (card menu): one weight for every unchecked working set.
- Hint card: green `Go up` badge with the +jump and why ("All 4 sets hit 10 reps at 135"), or neutral `Repeat` with why ("2 of 3 sets hit 10 ... hit 10 on every set to go up"). Checked sets show ▲ / = / ▼ against last time (`trendOf`).
- Top arrows now move a week (same weekday); `Today` chip jumps back (disabled while on today); the week strip still picks the day.
- Tests: `log.test.js` (hint reasons, removeFromTemplate, templateHas, trendOf), `log.e2e.py` (v14.1 block).

## v15 — Program board (part 1 of 2)
- New `src/screens/ProgramScreen.jsx`: week board (‹ › change week, title opens All weeks), the weekly coaching line (moved here from Home, program mode only), a plain-words balance strip with a Fix button, seven day cards (exercises and cardio, EDITED tag, logged check, today).
- Tap a day -> `DaySheet` (`src/components/program/`): tap a row to edit sets, reps/time and note in place, Replace exercise, swipe left to delete, Reorder mode with up/down arrows (no drag), + Add exercise (library picker or custom), cardio inside the day (add, edit, remove). A logged day is read-only. Nothing saves until Done.
- Scope toast (`src/program.js` `applyDayEdit`): Done saves at once as "This phase" (routine mode: "Every week"); the toast moves it to "This week only" (a per-date override) or "All phases", and Undo restores the exact snapshot. 8 s, one level. A template scope clears that date's own exercise/cardio override so the edit is visible. No storage migration: same `program:days` lists (a shared list splits per phase on first phase edit), same `program:overrides`.
- All weeks sheet: one line per week with six dots (green = logged), jump, + Add week, Remove last week (only if it has not started). Edits `program:phases`.
- Menu (⋯): Phases & structure and Focus open the previous editor (`ProgramEditor`, now with an `initialTab` prop), Equipment opens Settings, Routine mode, New program. Fix and the day sheet's Balance button open the Focus view.
- Not in part 1 (v15.1): the redesigned Balance sheet (plain Light/On/Heavy tags, Details, Top picks, More options paging) and the Focus sheet changes. Day name/colour editing stays in Phases & structure.
- Tests: `tests/program.test.js`, `tests/program.e2e.py`; `program-focus.e2e.py` opens the editor through the menu.

## v15.1 — Balance and Focus sheets, countdown beeps
- `BalanceSheet` (`src/components/program/`): headline in plain words ("Hamstrings and chest are light vs focus: Balanced"), `Focus: <preset> ▾` button, scope chips (Whole program / each phase), Light / On / Heavy tag per group (threshold 2 points, within-group expand), Details (Shape and Vs focus radars), Top picks (3 best moves, Apply all), More options (group chips, Add / Replace / Full routine, 6 per page, 24 per mode). Applying saves at once with an Undo toast (template of the chosen scope).
- `FocusSheet`: presets with one-line description, radar (dashed focus, faint plan), Show numbers, Dials by group (Low / Normal / High). Saves on every change.
- Entry points: balance strip (tap or Fix), ⋯ menu (Balance, Focus), day sheet Balance link. The old Focus tab and `FocusView`/`RecommendPanel` are removed from the editor (now Template/Routine and Week overrides only).
- `src/program.js`: `tagOf`, `plainLine`, `scopeRange`. `recommend()` accepts `limit` and `perDay`.
- Countdown beeps (sound only, no vibration, uses the beep volume; 0 = silent): rest timer ticks (1000 Hz) over the last 5 s then a three-tone chime at 0. Holds (planks) tick over the last 5 s before the low end of the target, chime at the low end, one soft beep (660 Hz) at the high end.
- Limits: beeps do not play while the phone is locked or the app is backgrounded; swipe only tested with a simulated mouse (needs on-device check).
- Tests: `program.test.js` (+tagOf/plainLine/scopeRange), `program.e2e.py`, `program-focus.e2e.py`, `recommend.e2e.py` rewritten for the sheets, `log.e2e.py` beep block with a fake AudioContext.

## v15.2 — Balance/Focus follow-ups (from Shane's phone test)
- Focus and Balance sheets have navigation: Focus opened from Balance shows `‹ Balance` (back), a standalone Focus and Balance show ✕. (`Sheet` props `onBack`, `backLabel`, `showClose`.)
- Add suggestions have a day picker (defaults to the best-fit day; any non-rest day). The chosen `dayIdx` is passed to `applyRecActions`.
- The balance line names every light group (no longer cut at two).
- Focus sheet: presets and description first; the radar and Show numbers sit under "Show shape" (folded); Dials by group stay folded.
- Rest sheet: custom field prefilled with 30 s, selects on focus, larger input.
- "More options" kept as is (Shane chose to keep it). Swipe-delete confirmed working on Android.
- v15.2.1: the Start button on the rest sheet was width 100% and squeezed the custom field to nothing; now auto width (test checks the field is at least 150 px wide).

## v15.3 — Shape program page (Plan · Focus · Balance)
- One full-screen page `src/screens/ShapeProgram.jsx` with three tabs: **Plan** (the old `ProgramEditor`, now `embedded`: no own header, a "Save changes" button when dirty), **Focus** (shape and dials shown by default), **Balance** (Light/On/Heavy, Top picks, More options). One ✕ closes it. No nested sheets any more.
- Entry points: balance strip and Fix and the day sheet's Balance link open Balance; menu rows "Phases & structure" (Plan), "Balance", "Focus" open their tab. `Focus: <preset>` on Balance jumps to the Focus tab.
- Plan stays mounted, so unsaved edits survive tab switches (tab shows a dot). Balance shows "Unsaved changes in Plan" (Save changes / Discard) instead of suggestions until resolved, because it reads the saved program. Closing with unsaved edits asks Save and close / Discard.
- `planKey` remounts the Plan editor after Balance Apply or Undo so it never saves stale data. The editor no longer writes `settings.focus` (Focus tab owns it).
- `Sheet` has `inline` (content only), used by `BalanceSheet` and `FocusSheet` inside the page.
- Next agreed: guided first-time setup (goal, days and split, equipment, starting plan), then v16 Progress.

## v15.4 — Balance ribbon
- `src/components/program/BalanceRibbon.jsx`: ten segments (Ch Ba Sh Bi Tr Co Qu Ha Gl Ca), ▼ light (amber), ▲ heavy (blue), plain green on focus (threshold 2 points via `tagOf`). Tap a segment for its detail ("Hamstrings: light, 3.1 pts under your focus"); caption line and a `Balance ›` button (`onOpen`).
- Shown in three places: Plan tab (pinned, **live with unsaved edits**, computed from the editor's draft days/overrides/phases; caption says "(with your unsaved edits)"), day sheet (replaces the old Balance text link; saved data, not the day's draft), and Program board strip (under the sentence).
- `balanceCmp(settings, days, overrides, phases, routine)` in `src/program.js`.
- Tests: `program.e2e.py` (board ribbon, arrows, segment detail, day sheet ribbon opens Balance tab), `program-focus.e2e.py` (Plan ribbon pinned, unsaved-edits caption).
- Alternatives mocked and not built: one score, mini radar, "needs" chips, expanding bars, up/down bars, change toast. Shane chose the original ribbon.

## v15.5 — Exercise picker uses the Balance groups
- The Add Exercise picker's filter chips are now All plus the ten Balance groups (Chest, Back, Shoulders, Biceps, Triceps, Core, Quads, Hamstrings, Glutes, Calves) instead of the old Arms / Legs / Full Body. Each exercise's group is its heaviest-weighted Balance group (`primaryGroup` in `src/balance.js`, cached); the row badge shows the same group.
- Still on the old categories: the Progress screen's strength-by-muscle list (`MUSCLE_GROUPS` in `src/constants.js`). Move it to the ten groups in v16.

## v15.6 — Weekly-set Balance, Fix cards, radar in Focus
- Balance is now **sets per week per muscle vs an aim range** (`src/bands.js`), not share of total. Fractional counting (direct 1, indirect 0.5, already in `muscleWeights.js`). Aim ranges: Low 4–9, Normal 10–16, High 17–24 (`AIM`). These are **adjustable defaults, my reading of the research** (Pelland et al. 2025 fractional sets; growth detectable from about 4 sets, diminishing returns; per-session taper past about 11), not published thresholds. Status wording: Behind / On aim / Above.
- Balance tab: rows sorted Behind, Above, On aim, with a track (aim box + dot). Phase chips default to the current phase (routine mode = one week). Tap a Behind muscle for **Fix**.
- Fix: cards from `suggest()` (3 at a time, ✕ dismiss, Show more, Browse all with search). Each card shows from → to sets and side effects; adds have a day picker. **Add to plan edits the Plan draft** (nothing saved). Added cards flip to "In your plan draft"; Review in Plan.
- Plan tab: ribbon pinned from the live draft, NEW tags on rows added from Fix, bottom bar "N changes not saved" with Discard / Save changes, per-day note when one muscle passes 11 sets in a session. `ShapeProgram` holds the draft (`onDraft`) and calls `applyRef` into the editor.
- Focus tab: radar shown by default (dashed aim band low/high, solid plan), Show numbers, dials with aim ranges. Presets reworded to "aim".
- Removed: Top picks, Apply all, More options, Whole program scope, the save-first gate on Balance, BalanceSheet/FocusSheet. `recommend.js` is kept (tests; for the future setup wizard's full routine) but the UI no longer uses it.
- Ribbon: ▼ Behind (amber), ▲ Above (blue), plain green On aim; takes `rows`. `program.js`: `balanceRows`, `behindLine`, `currentPhaseIndex`.
- Tests: new `tests/bands.test.js`; program.test.js and the program, program-focus, recommend, library e2e files rewritten for the new flow.
- Next: Saved programs (favorites, automatic snapshots, preview/restore), then setup wizard, then v16 Progress (move its muscle list to the ten groups).

## v15.7 — Feedback on v15.6
- Fix on the Program board opens the full Balance list (not the worst muscle).
- Above muscles are tappable too: **Trim** view (`trim()` in `src/bands.js`) lists exercises that work the muscle with Drop a set / Remove, showing from → to and side effects. `applyRecActions` handles `kind:'sets'|'remove'`.
- Plan rows show the muscles each exercise works with weekly sets (`exerciseGroups`), e.g. "Chest 4 · Triceps 2".
- The per-session note now lists every muscle over 11 sets.

## v15.8 — Per-muscle aim ranges (adjustable)
- Normal aim is now per muscle (`DEFAULT_AIMS` in `src/bands.js`): Chest 10–20, Back 14–26, Shoulders 12–26, Biceps 8–18, Triceps 8–18, Core 4–12, Quads 8–16, Hamstrings 6–12, Glutes 6–15, Calves 6–12 (weekly sets, half credit for secondary work). Low = half the floor up to floor−1; High = ceiling+1 up to 1.5× ceiling.
- Basis: tally of three published PPL routines (Nippard, Built With Science, Athlean-X) plus the 10–20 middle position (Stronger By Science, Henselmans). My reading, not a published standard.
- Editable in Focus > Edit aim ranges (steppers per muscle, Reset to defaults), saved as `settings.aims`; invalid values fall back to defaults. `aimOf(settings, focus, g)` / `aimFor` / `normalAim`.
- Above rows say "fine if you are recovering well". E2E seeds set `aims` (Hamstrings/Calves 10–16, Chest 8–12) so Behind and Above exist for the test program.

## v15.9 — Saved programs
- Program menu > Saved programs (`SavedPrograms.jsx`, pure logic in `src/saved.js`, storage key `forgefit:program:saved`).
- Favorites (★, named, kept until deleted) and automatic copies (latest 10; favorites never count toward the 10). A copy holds days, phases, date overrides, focus and aims.
- Automatic copies are taken before: Save changes in Shape program, Load, New program, switching to Routine mode. Skipped when the program is identical to the newest saved one.
- Preview is read-only: phase chips, balance ribbon (with that copy's focus and aims), days and exercises. Favorites: Load, Rename, Delete. Automatic: Restore, Save as favorite, Delete.
- Loading confirms first, saves the current program as an automatic copy, replaces days/phases/focus/aims, keeps date overrides before today and takes overrides from today on from the copy. Logged sessions are never touched.
- Quick edits from the day sheet are not snapshotted (too frequent); only the big changes above.
- Tests: `tests/saved.test.js`, `tests/saved.e2e.py`.
- Next: setup wizard (goal/focus, days and split, equipment, starting plan via recommend.js full routine), then v16 Progress.

## v15.10 — Setup wizard (equipment first)
- `src/plan.js`: `generatePlan(answers)` → `{days, phases, settings}`. Answers: goal, focus, days (3–6), split, time (45/60/75), equip (gym/home/body), structure (phases/routine). Slot templates per day type, PREF ranking so main lifts come first, a fill loop (≤3 Fix add cards for Behind muscles) and trim loop (≤4 Trim cards for muscles >1.5 above aim). Thin pools (bodyweight) relax push/pull, borrow nearby muscles, then repeat exercises across days.
- `src/components/SetupWizard.jsx`: 5 steps (Goal, Focus, Days+split+length, Equipment, Preview+Structure). Used by Onboarding (basics → wizard; "Use the default program" skips) and by Program ⋯ → "Run setup again" (saves an automatic saved-program copy first, then replaces days/phases/settings, week 1).
- Day types now push/pull/legs/upper/lower/full (`dayAccepts`); mid-week rest days are `{type:'rest'}` entries (`isRestEntry`, `dayAt` returns null).
- Test mode: open index.html with `?fresh=1` (or `#fresh`) → storage prefix `forgefit-test:` (empty store, shows first-time setup, real data untouched). `?fresh=reset` also empties the test store. Fallback: in-app "Run setup again".
- Tests: `tests/plan.test.js`, `tests/wizard.e2e.py`. All suites pass.
- Wizard order: Equipment, Goal, Focus, Days/split/length, Preview. Equipment has a Custom option (tick types; Bodyweight always on; `equip:'custom'` + `custom:[]`, `equipmentOffFor(key, custom)`). `limitedEquip()` (no barbell/machine/cable/smith/levergym) shows a note on the Days step, preselects full-body splits and defaults to 3 days.
- Generator rework (focus-aware): main lifts seeded only for muscles whose aim midpoint ≥ 9; then a greedy fill adds exercises to the muscle furthest below its aim (first to the aim minimum, up to n+1 per day, then toward the middle; 2–4 sets scaled to the gap), on the day with least of that muscle; thin-pool pass prefers muscles lowest vs aim; trim loop (≤16) cuts sets from muscles >0.5 above aim. Preview notes when capacity (days × minutes) leaves a muscle Behind. Reported bug: V-taper 4-day UL had back/shoulders low and biceps/calves high; fixed and covered in tests/plan.test.js.
- Cardio (light): wizard step 5 "Do you want cardio?" (0–3 sessions a week; pick one or more of run/bike/swim/walk/row/elliptical; activities rotate). `generatePlan` puts `cardio:{phKey:{activity,label}}` on rest days first (spread out), then on the lightest lifting days; goal "Stay fit" defaults to 2 until the user touches it. `dayPlan` now reads planned cardio from the day's own entry (was Sunday's).
- Logging: CardioSheet has no effort/calories; one day can hold several activities (`rides[key]` = first activity + `more:[{type,duration,distance}]`; old entries still read via `cardioItems`/`cardioSummary` in utils.js). Progress Cardio card toggles Minutes (default) / Distance; stats use `ffCatVal`.
- Strength goal reps: main lifts 4–6, other compounds 6–8, accessories 8–12 (goal description says so).
- V-taper: fill avoids exercises that leak credit into muscles near their aim ceiling; sets are added to short muscles after days fill (≤4 sets each); upper days can reach n+2 exercises in the first pass.
- Matrix hardening (v15.10): `tests/plan-matrix.test.js` runs 792 plans (11 focus presets × 3 equipment × 3–6 days × 3 lengths × 2 goals). Found and fixed: full-body days could not take core/glutes/calves (core was 0 sets on every 3-day plan). Low aim ceiling is now max(Normal min − 1, 55% of Normal max) (biceps 4–10, calves 3–7), because pulling work gives biceps credit that the old 4–7 ceiling could not absorb. Wizard preview: all seven days (rest shown), weekly sets per muscle with change vs Balanced, equipment-limit note (few exercises for shoulders/biceps with bodyweight). Known limits: bodyweight-only has too few shoulder/biceps exercises; heavy-emphasis presets (Upper, Classic, V-taper) cannot fit in 3–4 days; Lower focus on a 6-day gym split leaves biceps ~4 above (pulling credit).
- Splits added: 4-day Push/Pull/Legs/Arms (`ppla`); 5-day Push/Pull/Legs/Upper/Lower (`pplul`); 6-day Upper/Lower ×3 (`ul3`), Arnold ×2 (`arnold`), Body-part (`bro6`), PPL+Upper/Lower+Arms (`hybrid`). New slot templates `chestback`, `sharms`.
- High-dial muscles now fill to the top of their aim (V-taper 6d/75 min: back 39, shoulders 38.5–39); trim cuts anything >0.25 above. Cardio 0–7 sessions; Sunday entry (`rest_6`, index 6) is added when cardio is chosen. Wizard preview is the balance bars only (no per-muscle list).
- `tests/plan-matrix.test.js` also covers all 13 split options and the V-taper top-of-aim check. Thresholds: de-emphasized muscles fewer sets ≥75%; 3–4 day gym/home Behind ≤25% of presets.
- Wizard preview now uses BalanceBars (BalanceView.jsx), the same per-muscle bars as the Balance list (read-only); Sunday is no longer listed twice when the plan already has a Sunday entry.
- Build my own plan: Days step button "Build my own plan instead" (`blankPlan` in plan.js): N empty full-body days (Day 1..N) as a weekly routine, equipment and focus kept; user adds exercises in Shape program, Fix suggests. Also works from Run setup again.

- Backup & export (v15.10): `src/backup.js` (logic), `src/components/BackupSheet.jsx` (Settings > Backup & export), `src/components/Welcome.jsx` (daily welcome card). Backup file = `{app:'forgefit', format:1, appVersion, exportedAt, data:{shortKey: rawJson}}`, named `forgefit-backup-YYYY-MM-DD.json`; the `backup:meta` bookkeeping key is never included. Import = replace everything (with summary, one-step undo kept in IndexedDB). Daily snapshot of all data on the first load of the day (IndexedDB `<prefix>-backup`, keeps 7; restore from the sheet). Welcome card shows once per day: Android/desktop Start saves the weekly file backup when none exists or the last is 7+ days old (folder -> share sheet -> download); iPhone shows Back up now (share sheet to Files/iCloud) or Skip (pauses 7 days). Folder: `showDirectoryPicker` (Chrome Android 132+) creates "ForgeFit Backups" inside the chosen parent, keeps the newest 8 files; permission may need a re-tap, Samsung Internet support is unconfirmed (falls back to Downloads). Exports: workouts CSV (a row per set), cardio CSV, program as readable text and CSV for the current and each saved program. `navigator.storage.persist()` is requested on load. Test flags: automated browsers (navigator.webdriver) skip the welcome unless `welcome` is in the URL search or hash (`index.html#welcome`); `?fresh=1` keeps its own `forgefit-test:` prefix and IndexedDB, so backups never touch real data. Tests: `tests/backup.test.js`, `tests/backup.e2e.py`.
- Backup folder picker is OFF by default (v15.10): on a Samsung phone (Chrome 158, Android 10) `showDirectoryPicker` killed the page (diagnostics log ended at "folder: opening picker"). `canPickFolder()` now needs `backup:meta.folderBeta === true`. Android/desktop backups go to Downloads or, with "Use the share sheet instead", to Drive via the share sheet. Settings > Backup & export > Diagnostics shows a step log (`backup:log`, never in backups); `main.jsx` has a crash screen. Tests: `tests/crashlog.e2e.py`.
- Share sheet (v15.10): Chrome on Android refuses to share `application/json` files, so `shareFile` tries the real type, then `text/plain` with the same name, then `<name>.txt`; each refusal is written to the step log. Import accepts .json and .txt.
- Share sheet order (v15.10): the device log showed `navigator.share` of the JSON file throwing NotAllowedError on Chrome 158/Android 10 even though `canShare` said yes. Non-iPhone now tries `<name>.json` as text/plain, then `<name>.json.txt`, then the JSON type, continuing after any non-abort error; failures are logged with file name and type.
- Share sheet (final, v15.10): device log showed Android allows ONE navigator.share per tap (later tries fail with "Must be handling a user gesture") and Chrome refuses a `.json` name even as text/plain ("Permission denied"). Non-iPhone now sends a single file `<name>.json.txt` as text/plain; iPhone sends the real JSON file. Import accepts .json and .txt.

## v16: Progress rebuild
Progress is four segments: Overview, Strength, Cardio, History (`src/screens/ProgressScreen.jsx`, parts in `src/components/progress/`). Logic is in `src/progress.js` (+ `src/lifts.js`), tested by `tests/progress.test.js` and `tests/progress.e2e.py`. Mockups: `docs/forgefit-v16-mockups.html`.
- **Est. max** = Epley, weight x (1 + min(reps,12)/30), always labelled "est. max" in the UI (help sheet explains). **PR** = a set whose est. max beats every earlier session; the row shows the actual set (e.g. 115 x 8), est. max is secondary. First time an exercise is logged is the baseline, not a PR. No separate "log a max" feature (decided).
- **Streaks**: a week counts at >= 75% of planned sessions (`COUNT_AT`); the current week counts as soon as it qualifies. Day streak = planned days in a row; rest days never break it. **Pause** (`settings.pause = {from,to?}`) freezes both; paused days show as rest (`ffDayStatus`).
- **Projections**: projected week balance (done + still planned vs each muscle's aim), consistency, strength pace (needs >= 4 sessions over >= 21 days, always shown as a range), optional exercise targets (`settings.targets`), weekly cardio target `settings.cardioTarget` (default 150 min, 0 = off).
- **Surfaces**: Welcome card streak block (no streak on the Log page, by choice), finish recap streak/next-milestone block.
- `Card` in `ui.jsx` now forwards extra props (data-testid etc.).
- Removed from use: CalCard, CardioCard, StatsCard, BalanceCard on Progress (files remain). Muscle balance drill-down is reached from the Overview balance card.
- Version 16.0 (`APP_VERSION` in `src/backup.js`).
- Later queue: how-to guides.

## Move session (v18.10)
- `src/move.js`: `moveSession(ctx, from, to, scope)`; scope 'week' swaps two dates through per-date overrides, 'every' swaps the two weekday entries in the program from that week on, moves later date overrides with their day, and freezes earlier weeks with overrides so history keeps its layout. Moving to a rest day is a swap with it. Sunday is a full training day option: `dayAt` and the 6-day loops (balance, bands, recommend, saved, AllWeeks) now cover index 6.
- Override model gained `ovr.rest` (date is rest) and `ovr.day` (full day meta for a date whose template is rest). `dayPlan` and `dayCard` honour both; balance and streaks already read `ovr.exercises`.
- UI: `components/log/MoveSheet.jsx` (modes move and pull = Train today), Move chip next to Today on Log, Train today on rest days, Undo toast, Move session row in the Program day sheet. Started, finished and past days cannot take part.
- Tests: `tests/move.test.js`, `tests/move.e2e.py`.
- Setup wizard, "Your starting plan": each training day has a Move button (sheet of the seven weekdays, rest day takes it, training day swaps). Uses `swapTemplate` from `move.js`; moves are kept on top of `generatePlan` and cleared if you go Back. Test: `tests/wizard.e2e.py`.

## History survives a new program (v18.11)
- Bug: New program / Run setup again set `startDate` to this week, and streaks, consistency and the "All" ranges only counted from `startDate`, so earlier history looked lost (data was never deleted).
- Fix: `sinceOf(settings, sessions, rides)` in utils.js = Monday of the earliest of startDate, `settings.since`, first logged workout or ride. App passes a derived `view` settings (with `since`) to every screen; `startDate` still drives week numbers and phases. Days and weeks before `startDate` are judged by the current plan template carried backward (missed training days are missed), so weeks only count when they met the weekly requirement.
- "Run setup again" now asks to confirm on Replace my program; New program confirm text updated. Tests in `tests/move.test.js` and `tests/wizard.e2e.py`.

## Rolling cycles (v18.12)
- A program can run on a cycle instead of a week: `settings.cycle` = length in days (absent = normal 7-day week), `days` has one entry per cycle position, `settings.shifts = [{from, by}]` pushes the cycle later from a date on. `getWeekAndDay(start, date, settings)` returns the cycle position as `dayIndex` (and now rounds the day count, so daylight saving no longer shifts dates before the start). `startDate` stays a Monday so week numbers, phases and the board still line up; Day 1 is today via a shift.
- Wizard: Schedule (Fixed week / Rolling cycle), Rhythm (every other day, 2 on 1 off, 3 on 1 off) and 3 to 5 sessions; `cycleLayout(n, g)` and `RHYTHMS` in plan.js; `generatePlan` and `blankPlan` honour `a.sched`, `a.rhythm`. Saved snapshots keep `cycle` and `shifts`.
- Move sheet on a cycle plan: This day only / Shift the cycle (`shiftCycle`) plus Skip this session (`skipSession`); Every week is hidden. Log subtitle shows "Day N of L".
- `dayCard` returns `ti` (template index) alongside `i` (weekday); edits use `ti`. Not done: a Schedule editor to add or remove cycle days after setup (day edits and Move work; switch by running setup again).
- Tests: `tests/cycle.test.js`, `tests/cycle.e2e.py`.
- Snapshots also keep `mode` and `startDate`; restoring an automatic copy puts them back (Routine mode, week count). Favorites still load only the plan. Reason: New program switches Routine users to Week 1 / Phase 1, so Balance and Plan then show Phase 1 numbers (routine uses the last phase).

## Reset to plan
Per-date overrides (Move, Add exercise today, one-day edits) beat the template, so a stale one hides routine/plan edits (e.g. chest 17 vs 21.5). Program menu "Reset this week to the plan" clears this week's unlogged overrides (undo toast); the day sheet shows "Reset to plan" when that day has a saved list. Test: tests/reset.e2e.py.
Routine-mode Balance (balanceRows) ignores per-date overrides before today: a routine week describes the plan, and lists baked on logged days hid routine edits (chest 17 vs 21.5). Reset this week skips logged days by design.

## Schedule (change after setup)
Program menu > Schedule opens ScheduleSheet (src/components/program/ScheduleSheet.jsx), logic in src/schedule.js (pure, tests/schedule.test.js; UI tests/schedule.e2e.py).
- Switch fixed week <-> rolling cycle, rhythm (every other day / 2 on 1 off / 3 on 1 off), 3-6 sessions, training weekdays for a fixed week, start day (today, or tomorrow if today is started, up to 13 days out).
- Sessions keep their exercises. Extra sessions go to "Not scheduled" (kept in the program); a short pool gets empty sessions.
- Cycle edits: up/down reorder (swaps sessions, rests keep their slots), Remove, + Session, + Rest day (min 3 days, at least one session). Editing a cycle keeps today on the same day (anchorAfterEdit).
- applySchedule: sets/clears settings.cycle and settings.shifts (Day 1 = start day), clears per-date overrides from the start day on, and freezes earlier dates (back to startDate, max 200 days) as per-date overrides so history keeps its layout. startDate is unchanged, so weeks and phases keep counting.
- Program applies an automatic copy first (Saved programs) and shows an Undo toast.

## Log: where should this go?
Adding or editing an exercise on Log, for a day that follows the plan, shows a switch in the exercise editor itself (ExerciseEditorModal prop `scope`, testids scope-switch / scope-plan / scope-today): Every week (Routine) / This phase (Program) or Today only. The button reads e.g. "Add Exercise · Every week". Routine defaults to the plan, Program defaults to Today only. The plan choice goes through applyDayEdit('phase') and drops the date's one-day list (LogScreen commitList). ExercisePicker passes `scope` to its editor and hands the choice to onSelect(ex, scope). Swap and Remove keep their own Today / Program choice. Reorder stays today only. Days with no plan entry (rest days) get no switch and save for today. Test: tests/scope.e2e.py.

## Program menu (consolidated)
Program header: star (testid saved-star, opens Saved programs, filled when the current days+phases match a favorite) and the ... menu.
Menu groups: Plan (Shape program opens on the Plan tab with Balance and Focus as tabs, Schedule, Reset this week to the plan) and Start over (Start a new program, Routine mode when not already on it). Removed rows: Phases & structure, Balance, Focus, Run setup again, Saved programs, Equipment (Settings has it).
Start a new program sheet (testids start-guided / start-own / start-restart / start-continue): Guided setup opens the wizard, Build my own opens the wizard with own=true (the days step ends with "Build my plan" and uses blankPlan), Restart this plan from this week uses the old New program confirm. Test: tests/menu.e2e.py. Mockup: docs/forgefit-menu-mockups.html.

## Last week card (Progress → Overview)
- Sits directly under the Consistency card. Overview order: Consistency, Last week, Next milestone, tiles, Recent PRs, This week balance (bottom). `lastWeek(ctx)` in src/progress.js (null until one finished week exists); card in src/components/progress/LastWeek.jsx.
- Shows sessions done of planned ("Plan met" / "N missed"), volume (work sets, weight x reps, formatted like 31.4k) with % vs the week before, records count with names, and a one-line note of muscles short of / above their aim (from the 1W Balance data).
- "Details ›" lists the week's workouts (label, exercise count, volume); missed days read "Missed"; tapping a done row opens that workout.
- Tests: progress.test.js (last week card), progress.e2e.py.

## Info decks (per tab)
- Info icon (top bar, left of Settings) opens a full-screen swipeable deck for the current tab (Log / Program / Progress).
- Components: `src/components/InfoSheet.jsx` (deck UI), `src/helpDecks.js` (slide text, frames, legends). Pictures are `help/<id>.webp`, loaded lazily from the site root.
- Pictures are regenerated from the real app with `python3 tools/help-shots.py` (seed account in `tools/help-shots/`). Re-run after UI changes that affect a pictured screen.
- Deploy must copy `help/` and `sw.js`. Tests: `tests/info.e2e.py`.
- Settings > "Getting started guide" replays the first-week intro cards (separate from these decks).
- After retaking pictures, run `python3 tools/help-trim.py` then `python3 tools/help-split.py` (splits tall pictures into two readable views and writes src/helpSplit.js), then rebuild.

## Exercise chart (Progress > exercise)
- `Chart` in `src/components/progress/ExercisePage.jsx`: labelled axes, touch/drag scrubbing with a readout (date, best set, est. max, change), time views 3M / 6M / 1Y / All (views that add nothing are hidden; opens on All under 12 sessions, otherwise the shortest view with 4+ sessions), no dots (one gold dot marks the best), weekly best in All when over 100 sessions, target line and the date the pace line crosses it. Test: `tests/chart.e2e.py`.
- Chart toggle: `Est. max | Heaviest` (settings.chartMode 'e'|'w'). Heaviest plots the weight of each session's best set, with its own pace (`x.paceW`, paceOf with a pick fn) and its own target (settings.targetsW); the date is labelled rough. Readout leads with the real set (e.g. 157.5 × 8) and shows the est. max beside it.

## Weight format (per exercise)
- Menu ⋯ > Weight format: Total (default), Per side (+ starting weight: bar, EZ, trap, lever arms, none, or custom) or Each (dumbbells).
- The app ALWAYS stores the total (`start + 2 × per side`). Per side only changes how a set is typed and read. Charts, targets, PRs and recaps use totals. Saved in `settings.wfmt = { [exId]: { f: 'side', s: 20 } | { f: 'each' } }`; Total = no entry.
- `src/weightFormat.js` has the helpers (`fmtOf`, `toDisp`, `toTotal`, `dispStr`, `totalStr`, `convertSessions`, `suggestCut`). Display uses them in `SetRow` (input keeps a draft so decimals type cleanly; grey "= N total" under a typed box), `TargetBlock` (target in the typed unit, "+N" per side, "= N total"), `LastLine`, the Last column, the closed-card target line and Set all weights.
- Weight format sheet (`WeightFormatSheet` in Sheets.jsx) also holds "Convert earlier sessions": it spots the jump to totals (`suggestCut`: first session ≥ 1.8× the one before), lets you pick a cut, rewrites that exercise's sets up to the cut (`start + 2 × logged`), stashes an undo copy (`stashUndo`) and offers Undo (restores and reloads). The heaviest-weight target (`targetsW`) is converted; the est. max target is not.
- No plate lists on cards. A plates tool was left out for now.
- Tests: `tests/wformat.e2e.py`.
- Switching to Per side on an exercise with history opens a second step (in `WeightFormatSheet`): "Convert earlier sessions?". Clues: a jump of ≥1.8× (cut set there) or every weight under the starting weight (must be per side). Otherwise it says it cannot tell and highlights nothing. It shows the last session both ways. Convert also converts unfinished draft sets for that exercise (`setDraft` in LogScreen `onConvert`).
- Undo and Convert back: after Convert in the switch step the sheet stays open ("Converted N sessions") with an Undo that reverses the math on the same sessions and drafts (`convWeight(F, w, back)`: back = (w − start) ÷ 2). The Weight format sheet's convert section also has "Convert back" for a conversion done by mistake. Undo is per exercise, so it never rolls back other days (the Backup "Undo last restore" still exists but restores everything).
- Exercise menu is now 9 rows in three groups (How to, History, Skip, Set all weights / Edit, Swap, Weight settings / Remove today, Remove from program). Move up/down are gone (reorder lives in Program > day > Reorder). "Weight settings" is `WeightFormatSheet`: a Weight jump row (opens the existing ProgressionSheet), the format, Convert earlier sessions, and an optional `PlatesCalc` (plates for one side, heaviest on the inside, bar from the Per side start or chips; starts at this week's target; changes nothing in the log).
- Update: the menu has no How to row (the ? button does it) and no Weight jump row inside the weight sheet (the Progression pill opens it). "Plates" is its own menu row and sheet (`PlatesSheet`); the picture draws the shaft, the collar, then plates heaviest next to the collar to lightest outside. The weight format row is "Weight format".
- Exercise menu is grouped with mini headers: This exercise today (History, Skip), Weights (Set all weights, Weight format, Plates), Exercise (Edit, Swap), Remove. The plates picture has the long shaft on the left (toward the middle of the bar), the collar, plates heaviest first, and the short end of the bar on the right.
- Audit round: the Weight format sheet fits one screen (bar weights are plain numbers; Convert earlier sessions is a row that opens the per-side question, which also has "I converted by mistake. Convert back"). History sheet reads in the card's format. Dumbbell exercises default to Each (label only; `fmtOf(settings, id, ex)`), and choosing Total is remembered as `{ f: 'total' }`. Progress > exercise says "total" and explains it for per-side exercises. Settings has a version line and "Reload latest version" (updates the service worker, clears caches, refetches the page with `cache: 'reload'`, then reloads; logs are untouched). Tests: `tests/wformat.e2e.py`, `tests/wformat.unit.mjs`.

## Timers, holds and warm-ups (dev, after v19.7)
- Running hold lives in the day's draft (`draft[key].hold = {id,i,start}`, wall-clock), so it survives tab changes and reloads. `LogScreen` derives `hold` from the draft.
- Timed sets have a seconds box next to Start (`Seconds set N`): type a time, or fix a finished one. Check logs a typed time without the timer.
- Timed progression: `holdTarget` / `holdWhy` in `log.js` (weakest set decides: all sets at the bottom → +5 s × step, top of range → same hold, make it harder, short/missing sets or 3+ weeks → repeat). Shown via `HoldTargetBlock`; the seconds box placeholder is the target.
- Beeps: every 30 s on holds (soft), skipped within 2 s of the top-of-range beep or during the goal countdown. The warm-up/cool-down player now gets `beep`: ticks over the last 3 s, chime at zero, soft every 30 s of a long hold.
- One-leg warm-ups (`ONE_SIDED` in `stretches.js`, because `stretchLibrary.js` is generated): Left then Right; one-leg circles are left forward/backward, then right.
- Body chart: one floor spotlight under each figure; "color" spelling.

## What's new rules and test runner (dev)
- `unseenReleases`: newest big releases get cards (max 5 cards total, the newest always complete); plain releases and big ones that did not fit go on one "Also new" list (max 4). Settings > What's new shows every release (`WhatsNew history`).
- `node tools/test.js` runs units plus browser tests for files that differ from ../forgefit-dev (4 in parallel, prints failures only). `--full` runs everything (about 2 min): use before syncing to dev and before any live push. `node tools/test.js body log` picks areas by name. Unmapped changes (App.jsx, etc.) fall back to full.

## Custom exercise muscles (dev)
- Exercise editor has "Muscles worked": main muscle (one of the 10 balance groups) plus optional "Also works", with a "How this works" note. Saved as `exercise.muscles = { g, also: [] }`.
- `chosenProfile` / `profileFor(id, index, name, ex)` in `balance.js`: the main group gets 70% of the work (100% with no "also"), split inside the group by `GEN`; "also" groups share 30%. Always approximate. Beats name guessing; `primaryGroup`'s cache key includes the choice.
- No choice: the name rules guess (`GEN_RULES`); no match: the exercise is not counted. Built-in library exercises keep their detailed data unless the person overrides.

## Bodyweight progression, switch silence, credits (dev)
- `bodyTarget` / `bodyWhy` in `log.js`, `BodyTargetBlock` / `bodyLine` in `TargetBlock.jsx`, wired in LogScreen like the hold target: weakest set reaches the same reps -> +step reps; all sets at the top -> add weight (the jump) or a harder variation and restart at the bottom; "To failure" (no range) -> beat the weakest set; short/missing sets or 3+ weeks away -> repeat. Ghost values prefill the target reps and added weight.
- Warm-up/cool-down player: no beeps during the 3 s switch countdown (only the hold phase ticks, chimes and 30 s beeps).
- Settings footer has a Credits block (free-exercise-db, Unlicense; body drawings MIT notice from `CREDIT`).

## Metal look (dev only, v19.10 candidate)
Cool gunmetal surfaces in place of flat steel: `theme.metal` (1px top highlight + soft sheen + gunmetal) now backs every card, chip and panel that used `theme.steel` as a background (`theme.steel` stays a plain color for SVG strokes). Tokens cooled slightly (black, carbon, steel, raised, border). Orange gradient (`theme.btn`) is for active states only: tab bar (top line + orange icon and label), segmented controls and range pills. Bars in the strength chart are still white; day colors unchanged.

## Color roles (dev only)
`theme.cta` (orange gradient) = primary action, top tab bars (Progress, Shape program, Body modes), bottom tab line (4px), rest-timer progress, chart bars, today's ring, brand. `theme.btn` (soft steel gradient, dark text) = selected chips, segments, toggles that are on (dark knob), sliders. `theme.done` (green gradient) = checked sets and warm-up checks. Gold stays for records and streaks. Danger text is a lighter red, never the gradient. The Focus default "Normal" dial is a steel outline when selected.
Update: selected Focus dials, including Normal, use `theme.btn` (steel with dark text). `theme.done` green carries the metal sheen (1px top highlight plus a diagonal sheen).

## Log updates (dev, v19.11 candidate)
Set rows show a change badge on checked sets: weight (gold up, red down, = same) and reps (green up, red down, = same; reps only compare when the weight is unchanged, like main), versus the same set last time; the Last column no longer shows an arrow. Bottom tabs: active icon and label use the orange gradient (`url(#ffTab)` defs in App), no bar. The Log header is unchanged (an experiment with a pinned header and floating Rest was reverted). Stretch player: 5 s "Get ready" phase (`prep`) between different stretches in auto mode. Streak squares use one red, orange, yellow, pale yellow, white scale per run (white at week 36) (`streakAt` in Consistency.jsx); finished runs keep their colours. Selected equipment/day/unit chips use dark text.
Progress: the tab bar is sticky under the fixed top bar (`progress-pin`; the content wrapper is overflow visible on that tab). History logged days are dark tiles with a glint rim.
