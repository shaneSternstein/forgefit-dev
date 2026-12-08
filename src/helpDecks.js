// Per-tab help decks opened by the info icon. Pictures live in help/<id>.webp and are retaken by tools/help-shots.py.
// legend chips: { t, dot?: color, dash?: true, warn?: true }
export const HELP_DECKS = {
  log: [
    { id: 'l1', frames: ["L1"], h: "Your day at a glance", t: "Today's workout, the muscles it trains and about how long it takes. Tap a day to look ahead.", legend: [{"t": "Colored bar = type of day, set in your program"}] },
    { id: 'l2', frames: ["L2", "L2b"], h: "Hit the target, tap the check", t: "Each exercise has a target from last time. Green +1 rep means one more rep than last time. Progression changes the style.", legend: [{"t": "Grey = last time"}, {"t": "Green = going up"}] },
    { id: 'l3', frames: ["L3"], h: "Sets, warm-ups and notes", t: "+ Set, + Warm-up and + Note add to an exercise. Swipe a set left to delete it. Warm-up sets never count toward records or balance." },
    { id: 'l4', frames: ["L4", "L4b"], h: "Warm up and cool down", t: "Stretches are picked from the muscles that day works. Play all runs a guided timer that switches sides for you." },
    { id: 'l5', frames: ["Lh", "Lg", "L7"], h: "Help and options on each exercise", t: "The ? shows the muscles and steps for the move, with photos when online. The ... opens Swap, Skip today, History, Weight jump and Remove." },
    { id: 'l6', frames: ["L5", "L6"], h: "Move a day, time your rest", t: "Move shifts today's session to another day this week or every week. Rest starts a timer between sets." },
    { id: 'l7', frames: ["L8a", "L8"], h: "Finish the workout", t: "Check at least one set and Finish workout lights up. Tap it for a summary with new records and what to do next time." },
  ],
  program: [
    { id: 'p1', frames: ["P1"], h: "Weeks and phases", t: "Arrows change the week. Tap the title to see every week. The line under it is the advice for this phase." },
    { id: 'p2', frames: ["P2a", "P2"], h: "The muscle ribbon", t: "One box per muscle. Tap a box to see its weekly sets against its aim. Fix suggests exercises for muscles that are short.", legend: [{"t": "Ch Chest"}, {"t": "Ba Back"}, {"t": "Sh Shoulders"}, {"t": "Bi Biceps"}, {"t": "Tr Triceps"}, {"t": "Co Core"}, {"t": "Qu Quads"}, {"t": "Ha Hamstrings"}, {"t": "Gl Glutes"}, {"t": "Ca Calves"}, {"dot": "#E0263A", "t": "\u25bc Below aim, needs more sets"}, {"dot": "#F0C14B", "t": "\u25b2 Above aim, fine if you recover well"}, {"t": "Plain = on aim"}] },
    { id: 'p3', frames: ["P3"], h: "Your week, day by day", t: "Each card is a day with its exercises and cardio. Tap one to open it.", legend: [{"t": "Dot color = type of day"}, {"t": "EDITED = changed"}, {"t": "\u2713 = logged"}] },
    { id: 'p4', frames: ["P4"], h: "Edit a day", t: "Tap an exercise to edit it, Reorder to move them, or + Add exercise. Done saves it. A message offers This week only." },
    { id: 'p5', frames: ["P10", "P5"], h: "Shape program", t: "Open it from the ... menu. Plan edits the program itself. Template changes every future week, and Week overrides change one week." },
    { id: 'p6', frames: ["P6a", "P6", "P6n"], h: "Focus", t: "Pick a focus, like Upper focus or Glute focus, to set how much each muscle aims for. Show numbers lists your sets against each aim.", legend: [{"t": "Dashed band = aim"}, {"dot": "#E0263A", "t": "Red shape = your plan"}] },
    { id: 'p7', frames: ["P7a", "P7"], h: "Balance", t: "Weekly sets for each muscle against its aim, with the short ones first. Tap a short muscle for suggested exercises.", legend: [{"dot": "#E0263A", "t": "Below aim"}, {"dot": "#F0C14B", "t": "Above aim"}, {"t": "On aim"}, {"t": "Grey band = aim"}, {"t": "Bar = your sets"}] },
    { id: 'p8', frames: ["P1s", "P9"], h: "Saved programs", t: "Tap the star. Save current keeps a copy you can return to. The app also saves a copy before big changes." },
  ],
  progress: [
    { id: 'p1', frames: ["R1"], h: "Consistency", t: "Weeks in a row you hit your plan, and days in a row. Rest days never break a streak. Pause my streak covers travel.", legend: [{"dot": "#E0702A", "t": "Full week"}, {"dot": "#E0263A", "t": "Counted"}, {"t": "Missed"}, {"dash": 1, "t": "This week"}] },
    { id: 'p2', frames: ["R3", "R2"], h: "Last week", t: "Sessions, volume and records from last week, and which muscles fell short. Details lists each workout." },
    { id: 'p3', frames: ["R4"], h: "Milestones and records", t: "Your next milestone and pace, 30-day totals, and your newest records." },
    { id: 'p4', frames: ["R5"], h: "Balance this week", t: "Sets per muscle this week against its aim band.", legend: [{"dot": "#E0263A", "t": "Short of aim"}, {"dot": "#F0C14B", "t": "Above aim"}, {"t": "On aim"}, {"t": "Band = aim"}, {"t": "0+17 = done + still planned"}] },
    { id: 'p5', frames: ["R6", "R7"], h: "Strength", t: "Each line is an exercise's trend. Tap one for its chart. Est. max is a guess at your best single lift from weight and reps.", legend: [{"dot": "#E0263A", "t": "Solid = est. max"}, {"t": "Dashed = where you are heading"}, {"t": "Shade = likely range"}] },
    { id: 'p6', frames: ["R8"], h: "Cardio", t: "Minutes or distance per week. Switch between 4 weeks and 6 months, and set a weekly target.", legend: [{"t": "Dashed = weekly target"}, {"t": "Hatched = this week"}] },
    { id: 'p7', frames: ["R9"], h: "History", t: "Every day you trained, then every workout and cardio session below. Tap one to open it.", legend: [{"t": "Bar color = type of day"}, {"dot": "#8A8A90", "t": "Grey = cardio"}] },
  ],
};
export const HELP_TITLES = { log: 'Using the Log', program: 'Using Program', progress: 'Using Progress' };
