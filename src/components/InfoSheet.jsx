import React from 'react';
import { theme } from '../theme.js';
import { Sheet } from './log/Sheet.jsx';
import { Icon } from './ui.jsx';

// "How this screen works": one short sheet per tab, opened by the info icon in the top bar.
export const HELP = {
  log: { title: 'Using the Log', sub: "Today's workout, one card per exercise", items: [
    ['Targets', "This week's weight and reps. Tap the check to accept them, or change the numbers first. Week one has none yet."],
    ['Progression', 'Choose how an exercise moves up: more reps first, or more weight.'],
    ['+ Set, + Warm-up, + Note', 'Add a set, a lighter warm-up set, or a note. Tap a note to edit it.'],
    ['Warm-up and cool-down', 'Play all runs a guided timer. Turn them off in Program.'],
    ['Move, Rest, Finish', 'Move shifts the session to another day. Rest times your break. Finish saves the workout.']] },
  program: { title: 'Using Program', sub: 'Your plan, week by week', items: [
    ['Weeks and phases', 'Swipe or use the arrows to move between weeks. The title shows which phase you are in.'],
    ['Every muscle is on aim', 'Shows whether the plan covers each muscle group. Tap one to see what trains it.'],
    ['Tap a day', 'Open it to see the exercises and change them.'],
    ['Star and the ... menu', 'The star opens your saved programs so you can go back to one. The menu holds program tools, like starting a new program.']] },
  progress: { title: 'Using Progress', sub: 'How you are trending', items: [
    ['Consistency', 'Weeks where you hit your plan, and your streak of planned days in a row. Rest days never break it. Pause it for travel or injury.'],
    ['Last week', 'Sessions, total volume and any records from the week before. Appears after your first finished week.'],
    ['Estimated max', 'A guess at your best single lift, worked out from weight and reps. It is a guide, not something you have to test.'],
    ['Strength, Cardio, History', 'Tap an exercise for its chart and every logged set. Cardio and past workouts are in their own tabs.']] },
};

export function InfoButton({ onClick }) {
  return <button aria-label="How this screen works" data-testid="info-btn" onClick={onClick} style={{ background: theme.steel, border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={theme.sub} strokeWidth="2" strokeLinecap="round" style={{ display: 'block' }}><circle cx="12" cy="12" r="9" /><line x1="12" y1="7.8" x2="12" y2="8.2" /><line x1="12" y1="11" x2="12" y2="16" /></svg>
  </button>;
}

export function InfoSheet({ tab, onClose, onReplayIntro }) {
  const h = HELP[tab] || HELP.log;
  return <Sheet title={h.title} onClose={onClose} z={900}>
    <div data-testid="info-sheet" style={{ fontSize: 12, color: theme.muted, margin: '-6px 0 8px' }}>{h.sub}</div>
    {h.items.map(([a, b]) => <div key={a} style={{ padding: '11px 0', borderTop: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{a}</div>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.45, marginTop: 2 }}>{b}</div>
    </div>)}
    <button data-testid="info-replay" onClick={onReplayIntro} style={{ width: '100%', marginTop: 4, borderTop: `1px solid ${theme.border}`, borderLeft: 'none', borderRight: 'none', borderBottom: 'none', background: 'none', padding: '14px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, color: '#FF7A2A', cursor: 'pointer' }}>
      <span>Getting started guide</span><Icon name="chevron-right" size={16} color="#FF7A2A" />
    </button>
  </Sheet>;
}
