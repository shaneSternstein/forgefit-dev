// v18 tokens. Names are kept from earlier versions so every screen picks them up.
// black = page, carbon = inputs and wells, steel = cards, raised = pressed/raised, phase = accent red.
export const theme = {
    black: "#0B0B0C",
    carbon: "#101012",
    steel: "#161618",
    raised: "#232326",
    border: "#2A2A2D",
    muted: "#6E6E73",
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
    btn: "linear-gradient(135deg,#D61F35,#F0402F 50%,#FF7A2A)",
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
