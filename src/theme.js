// v18 tokens. Names are kept from earlier versions so every screen picks them up.
// black = page, carbon = inputs and wells, steel = cards, raised = pressed/raised, phase = accent red.
export const theme = {
    black: "#08090B",
    carbon: "#0F1013",
    steel: "#15171A",
    raised: "#222428",
    border: "#30343A",
    muted: "#8A8D93",
    sub: "#A6A6AB",
    text: "#F5F5F5",
    white: "#FFFFFF",
    push: "#D73F6A",
    pull: "#127EEE",
    legs: "#0F9A48",
    full: "#9B5AD9",
    pelo: "#B5B5BA",      // cardio: neutral, no color of its own
    phase: "#E0263A",
    accent: "#E0263A",
    gold: "#F4BF3F",      // wins only
    good: "#2CAD58",
    up: "#5FD38D",        // more reps, plan met
    warn: "#F0C14B",      // a set that fell short
    // Cool metal surface: a 1px top highlight, a soft sheen from the top-left, then gunmetal. Use anywhere a card or panel sets background.
    metal: "linear-gradient(180deg,rgba(255,255,255,.09) 0,rgba(255,255,255,0) 1px),linear-gradient(115deg,rgba(255,255,255,.05),rgba(255,255,255,0) 38%),linear-gradient(180deg,#202328,#16181C)",
    metalWell: "linear-gradient(180deg,#0D0E10,#111215)",
    btn: "linear-gradient(180deg,#B7C2D1,#8794A8)",   // selected / on: light steel
    cta: "linear-gradient(135deg,#D61F35,#F0402F 50%,#F5622A)",   // the one primary action, today, brand
    done: "linear-gradient(180deg,rgba(255,255,255,.28) 0,rgba(255,255,255,0) 1px),linear-gradient(115deg,rgba(255,255,255,.16),rgba(255,255,255,0) 45%),linear-gradient(180deg,#2FB763,#1C8548)",   // finished
    font: "FF,system-ui,-apple-system,sans-serif",
    fontDisplay: "FD,FF,system-ui,sans-serif"
  };

// Big numbers and titles: Fira Black Italic, uppercase titles, tabular numerals.
export const disp = { fontFamily: theme.fontDisplay, fontWeight: 900, fontStyle: "normal", fontVariantNumeric: "tabular-nums", letterSpacing: 0 };
export const dispTitle = { ...disp, textTransform: "uppercase" };

export const CATEGORY_COLORS = {
    push: theme.push,
    pull: theme.pull,
    legs: theme.legs,
    upper: theme.pull,
    lower: theme.legs,
    full: theme.full
  };
