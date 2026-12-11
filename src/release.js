// RELEASE NOTES. Every push to the LIVE site must add an entry here (newest first) and bump the version.
// People see the "What's new" screen once, the first time they open the app on a version they have not seen.
// Write for the person using the app, in plain words: what changed and where to find it. Keep to 3 to 6 items.
export const RELEASES = [
  { version: '19.11', date: '2026-12-11', title: 'Clearer sets and streaks', items: [
    { h: 'See how each set changed', t: 'After you check a set, small badges show how much the weight changed from last time, and the reps when the weight stayed the same. Up is yellow for weight and green for reps, down is red.' },
    { h: 'Hotter streaks', t: 'Streak squares now run from red through orange and yellow to white-hot at 36 weeks. Finished streaks keep their colors and a new one starts at red.' },
    { h: 'Five seconds between stretches', t: 'Warm-ups and cool-downs now pause for a short Get ready countdown before the next stretch.' },
    { h: 'Easier to find your way', t: 'The bottom tab you are on glows orange, the Progress tabs stay in place as you scroll, and logged days in History are dark tiles.' },
    { h: 'Fixes', t: 'Selected buttons in the exercise editor now use dark text like the rest.' }
  ] },
  { version: '19.10', date: '2026-12-10', title: 'A new metal look', items: [
    { h: 'Dark metal to match the logo', t: 'Cards, buttons and sheets now have a cool gunmetal finish with bright edges, so buttons stand out from the background.' },
    { h: 'Orange where it matters', t: 'Orange marks your main action, the tab bars, the rest timer, chart bars and today. Light steel shows what is selected or on.' },
    { h: 'Green for finished', t: 'Checked sets and warm-ups turn a metallic green.' },
    { h: 'Easier to read', t: 'Grey text is brighter and the dark controls are easier to tell apart.' },
    { h: 'Less scrolling in Strength', t: 'Overall output is now at the top, and muscle groups fold open and closed. Saved programs tuck the auto ones into a fold.' }
  ] },
  { version: '19.9', date: '2026-12-10', title: 'Muscles and bodyweight progress', items: [
    { h: 'Pick the muscles for your own exercises', t: 'When you add or edit an exercise, choose the main muscle and anything it also works. Your choice feeds the muscle balance map. A short note on the form explains how.' },
    { h: 'Better muscle guesses', t: 'If you pick nothing, the app still guesses from the name. Bench rows and flat presses now land on the right muscle, and library exercises show their built-in muscles.' },
    { h: 'Progress for bodyweight exercises', t: 'Dips, push-ups and other bodyweight or to-failure exercises now suggest a target: add a rep when you hit the bottom of the range, then add weight or a harder variation once you hit the top.' },
    { h: 'Quieter warm-ups', t: 'The short pause between left and right in warm-ups and cool-downs no longer beeps. The countdown still beeps at the end of each hold.' },
    { h: 'Credits', t: 'Settings now credits the sources of the exercise library and body drawings.' }
  ] },
  { version: '19.8', date: '2026-12-09', title: 'Better timers and warm-ups', items: [
    { h: 'Holds keep running', t: 'A plank timer now keeps counting if you switch tabs or close the app. You can also type a time in the seconds box, or fix one after the hold.' },
    { h: 'Progress for timed exercises', t: 'Planks and other holds now suggest a target: add 5 seconds when every set hits the bottom of the range, and make it harder once you hit the top.' },
    { h: 'More beeps', t: 'Holds beep softly every 30 seconds so you know they are still going. Warm-up and cool-down timers now count down with beeps too. Both follow your timer beep volume.' },
    { h: 'Left and right warm-ups', t: 'One-leg warm-ups like leg raises, split squats and knee circles now go left, then right.' },
    { h: 'Update history', t: 'Settings now has a What\'s new row that lists every update, so you can catch up on anything you missed.' }
  ] },
  { version: '19.7', date: '2026-12-09', title: 'Body measurements', cards: [
    { art: 'shape', h: 'Body, in Progress', t: 'A new Body tab draws your shape from tape measurements and updates it as you grow. It stays off until you turn it on.' },
    { art: 'grow', h: 'See where you grew', t: 'Growth mode lights the muscles that changed, from graphite to orange. Slide the timeline to watch it happen.' },
    { art: 'tape', h: 'Know where to measure', t: 'Tap the ? beside any place on the Measure sheet to see exactly where the tape goes.' },
    { art: 'settings', h: 'Turn it on', t: 'Settings > Body measurements. It stays off unless you switch it on, and your data stays on your phone.', action: 'settings', cta: 'Turn it on' }
  ], items: [
    { h: 'A Body tab in Progress', t: 'Turn on Body measurements in Settings and Progress gets a Body tab: a front and back figure that reshapes from your tape measurements, with a timeline to see how you changed.' },
    { h: 'See where you grew', t: 'Growth mode lights the muscles that changed. This week shows what you trained. Tap any muscle for its numbers.' },
    { h: 'Where to measure', t: 'A ? beside every place on the Measure sheet shows where the tape goes, with a picture and plain steps.' },
    { h: 'Off until you want it', t: 'Body measurements are off by default. Your numbers stay on your phone and are part of Backup & export.' }
  ] },
  { version: '19.6', date: '2026-12-08', title: 'A new app icon', items: [
    { h: 'New look on your home screen', t: 'ForgeFit has a new icon: a swooping F in red to orange on a dark tile.' },
    { h: 'Not seeing it yet?', t: 'Your phone may keep the old icon for a while. If you want to add the app again to refresh it, back up first in Settings, Backup & export, since removing it can clear its data on some phones.' },
    { h: 'Browser tab too', t: 'The small icon in the browser tab uses the same F.' }
  ] },
  { version: '19.5', date: '2026-12-08', title: 'Easier weight format and a version number', items: [
    { h: 'Shorter Weight format sheet', t: 'Everything fits on one screen. Convert earlier sessions is a row under Save, and it can also convert back if you picked wrong.' },
    { h: 'Dumbbells say "each"', t: 'Dumbbell exercises now show "lbs each" on their own. You can switch any exercise back to Total.' },
    { h: 'History matches the card', t: 'If you log an exercise per side, its History sheet now shows per side numbers too. Progress marks its weights as totals.' },
    { h: 'Version and Reload latest', t: 'Settings shows the app version. If the installed app is behind, tap Reload latest version at the bottom. Your logs stay as they are.' }
  ] },
  { version: '19.4', date: '2026-12-08', title: 'Weight format and a plates calculator', items: [
    { h: 'Log per side if you like', t: 'Open an exercise menu > Weight format and pick Total, Per side or Each. Per side asks for the bar weight, lets you type one side, and still saves the total so your charts stay right.' },
    { h: 'Fix your history', t: 'Switching to Per side offers to convert earlier sessions. You can Undo it, and Convert back is always in the same sheet.' },
    { h: 'Plates calculator', t: 'Exercise menu > Plates shows what to load on each side, heaviest next to the bar. It never changes your log.' },
    { h: 'A tidier exercise menu', t: 'The menu is grouped under small headers. Move up and down are gone (use Reorder in Program) and How to is the ? button.' }
  ] },
  { version: '19.3', date: '2026-12-08', title: 'A better exercise chart', items: [
    { h: 'Read your progress', t: 'The chart now has labelled axes. Drag a finger along the line to see each session: the set you lifted, the estimated max and the change.' },
    { h: 'Time views', t: 'Switch between 3M, 6M, 1Y and All. Long histories show each week\'s best.' },
    { h: 'Est. max or Heaviest', t: 'Flip between your estimated max and the heaviest weight you lifted. Each has its own target.' },
    { h: 'Target date on the chart', t: 'Set a target and the chart marks the date you are on pace to reach it.' }
  ] },
  { version: '19.2', date: '2026-12-07', title: 'Help on every tab and a new app icon', items: [
    { h: 'Tap the i on any tab', t: 'Log, Program and Progress each have their own short slide guide with pictures. Swipe through, or tap Next.' },
    { h: 'Getting started cards', t: 'Five quick cards for your first week. Replay them any time from Settings > Getting started guide.' },
    { h: 'New app icon', t: 'ForgeFit has a new icon. Delete the old shortcut and add it to your home screen again to see it.' },
    { h: 'Install works properly', t: 'On Android the app now installs as a real app with its own icon.' }
  ] },
  { version: '19.1', date: '2026-12-07', title: 'Easier notes and a tidier Log card', items: [
    { h: 'Tap the note to edit it', t: 'On an exercise card in Log, tap the note itself to change it. No note yet? Tap + Note.' },
    { h: 'Clearer buttons at the bottom', t: '+ Set, + Warm-up and + Note are now outlined buttons, so it is obvious they can be tapped.' },
    { h: 'Progression sits with the target', t: 'Change how an exercise progresses from the Progression button right on its target line.' }
  ] },
  { version: '19.0', date: '2026-12-07', title: 'Targets, stretches and a Last week card', items: [
    { h: 'Clearer targets on Log', t: 'Each exercise now leads with this week\'s target (weight and reps), then last time, then your note. Checking a set accepts the target, and each checked set shows how many reps you gained or lost.' },
    { h: 'Rep suggestions', t: 'Add reps each week until you reach the top of the range, then add weight and start low again. Change the style per exercise from "Progression" on the card, or for all exercises.' },
    { h: 'Warm-up and cool-down', t: 'Dynamic stretches before you lift and static holds after, picked from the muscles that day works. Tap Play all for a guided timer that switches sides for you, and runs circles forward then backward. A back day gets more back stretches. Turn them on or off in Program > Stretches, or skip a day.' },
    { h: 'Last week card', t: 'Progress > Overview now shows how last week went next to this one, and the muscle balance moved to the bottom of the page.' }
  ] }
];
export const APP_VERSION = RELEASES[0].version;
const num = v => String(v).split('.').map(n => parseInt(n, 10) || 0);
export const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
// Releases the person has not seen yet, newest first. Nothing seen yet: just the latest.
// Picture cards: the newest big releases, up to MAX_CARDS cards in all (the newest big release always gets all of its cards). Releases without cards,
// or big ones that did not fit, ride along on one "Also new" list (at most MAX_LIST of them). Anything left out stays in Settings > What's new.
export const MAX_CARDS = 5, MAX_LIST = 4;
export function unseenReleases(seen) {
  if (!seen) return RELEASES.slice(0, 1);
  const all = RELEASES.filter(r => newer(r.version, seen)), out = []; let cards = 0;
  all.forEach(r => { if (r.cards && (!cards || cards + r.cards.length <= MAX_CARDS)) { cards += r.cards.length; out.push(r); } });
  all.filter(r => !out.includes(r) && !r.cards).slice(0, MAX_LIST).forEach(r => out.push(r));
  return all.filter(r => out.includes(r));
}
