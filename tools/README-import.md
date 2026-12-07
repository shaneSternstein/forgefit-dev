# free-exercise-db importer

Converts `dist/exercises.json` from free-exercise-db (Unlicense) into ForgeFit's muscle-weight format.

    node tools/import-exercises.js path/to/exercises.json src tools/import-review.csv

Writes `src/importedLibrary.js` (offline, trimmed: id, name, equipment, group, tier-2 weights) and `tools/import-review.csv`
(rows where a tag was corrected or ignored). The app imports the result through `src/library.js`.

## Rules
- Keeps categories: strength, powerlifting, olympic weightlifting, strongman. Skips stretching, cardio, plyometrics.
- Primary tag -> that group's split (1.00). Each secondary group -> 0.50, split shared if several tags land in one group.
- Secondary tags in the primary's own group are ignored (the primary split already spans the group).
- Name rules refine regions (incline -> upper chest, decline/dip -> lower chest, rear/face pull -> rear delt, lateral -> side delt,
  overhead/french -> triceps long head, hammer -> brachialis, and so on). Same split values as the weight table's Splits sheet.
- Known tag fix: bench/board press tagged triceps-primary becomes chest-primary with triceps secondary.
- Equipment maps to the app's list (body only -> Bodyweight, e-z curl bar -> Barbell, Smith and pull-up bar detected by name).
- Duplicates by normalized name are dropped. The 77 hand-tuned exercises should take precedence in the merge (not built yet).
- Head-level rows (biceps, triceps, quads, calves) get est = 1 so the UI can label them estimated.

## Status (v13)
Run on the full file: 876 read, 677 kept, 0 check failures, 105 review rows (117 secondary tags inside the primary group ignored, 4 triceps->chest primary fixes).
Also writes sets/reps defaults (strength compound 3x8-12, isolation 3x12-15, powerlifting/olympic/strongman compound 4x5-8, static holds 3x30-60 sec), `cat` (s strength, p powerlifting, o olympic, x strongman) and `lvl` (0 beginner, 1 intermediate, 2 expert).
Source: github.com/yuhonas/free-exercise-db `dist/exercises.json` (876 records when imported, Nov 2026; the repo has no tags, so keep the input file or note the commit if re-importing).
Merge rules (in `src/library.js`): the 77 hand-tuned exercises win over imported ones with the same canonical name (word order, DB/BB, plurals ignored). Recommendations skip strongman, olympic and expert-level imports.
