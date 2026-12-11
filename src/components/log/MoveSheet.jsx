import React from 'react';
import { theme } from '../../theme.js';
import { Sheet, Tick } from './Sheet.jsx';
import { weekChoices, moveSession, shiftCycle, skipSession } from '../../move.js';
import { dayPlan } from '../../log.js';
import { addDays, startOfWeek } from '../../utils.js';
import { CATEGORY_COLORS } from '../../theme.js';

const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], WS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const eyebrow = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted };
const seg = on => ({ flex: 1, height: 36, borderRadius: 7, border: 'none', fontFamily: 'inherit', fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer', background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub });

function Strip({ ctx, mon, title }) {
  return <div style={{ marginBottom: 6 }}>
    <div style={{ ...eyebrow, margin: '0 0 5px' }}>{title}</div>
    <div style={{ display: 'flex', gap: 4 }}>{L.map((l, i) => { const p = dayPlan(addDays(mon, i), { ...ctx, sessions: {} });
      return <div key={i} style={{ flex: 1, height: 30, borderRadius: 7, background: theme.metal, position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 4, fontSize: 10, fontWeight: 700, color: theme.sub }}>{l}
        <i style={{ position: 'absolute', left: 6, right: 6, bottom: 5, height: 3, borderRadius: 2, background: p.day ? (p.color || CATEGORY_COLORS[p.day.type] || theme.sub) : theme.raised }} /></div>; })}</div>
  </div>;
}

// mode 'move': pick a day for the session on `date`. mode 'pull' (Train today): pick a session this week to bring to `date`, a rest day.
export function MoveSheet({ mode, date, ctx, sessions, draft, rides, onApply, onClose }) {
  const pull = mode === 'pull', choices = React.useMemo(() => weekChoices(date, ctx, sessions, draft, rides), [date, ctx, sessions, draft, rides]);
  const cyc = !!ctx.settings.cycle, [scope, setScope] = React.useState('week'), [pick, setPick] = React.useState(null);
  const me = choices.find(c => c.key === choices.find(x => x.d.getTime() === date.getTime()).key);
  const label = c => c.plan.day ? c.plan.day.label : 'Rest';
  const offTable = () => false;
  const selectable = c => c.key !== me.key && !c.blocked && !offTable(c) && (pull ? !c.rest : true) && !(pull && c.key < me.key);
  const chosen = pick && choices.find(c => c.key === pick && selectable(c));
  const from = pull ? chosen : me, to = pull ? me : chosen;
  const shifting = scope === 'shift', res = shifting ? { days: ctx.days, overrides: ctx.overrides, settings: shiftCycle(ctx.settings, date) } : chosen ? moveSession(ctx, from.d, to.d, scope) : null;
  const sw = chosen && !chosen.rest && !(pull), sessionLabel = pull ? (chosen && label(chosen)) : label(me);
  const help = shifting ? 'Everything from ' + WD[me.k] + ' on moves one day later, so rest days stay evenly spaced. Past days stay as logged.' : !chosen ? (pull ? 'Pick a session you have not started. It moves to today.' : 'Pick a day. A rest day takes the session; a training day swaps with it.')
    : pull ? label(chosen) + ' moves from ' + WD[chosen.k] + ' to today. ' + WD[chosen.k] + ' becomes a rest day.' + (scope === 'every' ? ' Every week from this week on.' : '')
      : sw ? WD[chosen.k] + ' becomes ' + label(me) + ' and ' + WD[me.k] + ' becomes ' + label(chosen) + '.' + (scope === 'every' ? ' Every week from this week on.' : '')
        : WD[me.k] + ' becomes a rest day and ' + WD[chosen.k] + ' becomes ' + label(me) + '.' + (scope === 'every' ? ' Every week from this week on.' : ' Next week follows your plan.');
  const btn = shifting ? 'Shift the cycle one day' : !chosen ? (pull ? 'Pick a session' : 'Pick a day') : pull ? 'Move ' + label(chosen) + ' to today' : sw ? 'Swap with ' + WD[chosen.k] : scope === 'every' ? 'Move every week' : 'Move to ' + WD[chosen.k];
  const apply = () => {
    if (!res) return;
    if (shifting) return onApply(res, 'Cycle shifted one day from ' + WD[me.k]);
    const a = pull ? label(chosen) : label(me), where = pull ? 'today' : WD[chosen.k];
    onApply(res, (sw ? 'Swapped ' + label(me) + ' and ' + label(chosen) : a + ' moved to ' + where) + (scope === 'every' ? ' every week' : ''));
  };
  const mon = startOfWeek(date);
  return <Sheet eyebrow={pull ? 'Train today' : 'Move session'} title={pull ? 'Pull a session here' : label(me)} onClose={onClose} z={400}>
    <div data-testid="move-sheet">
      <div style={{ fontSize: 13, color: theme.sub, margin: '-6px 0 8px' }}>{pull ? 'Sessions this week you have not started.' : 'Pick a day this week.'}</div>
      {!shifting && <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }}>
        {choices.map(c => {
          const src = !pull && c.key === me.key, isMe = pull && c.key === me.key, ok = selectable(c), on = !!chosen && chosen.key === c.key;
          const hide = pull && !isMe && (c.rest || c.blocked || c.key < me.key); if (hide) return null;
          const right = src ? 'Moving' : isMe ? 'Today' : on ? (pull ? 'Pull to today ✓' : (c.rest ? 'Moving here ✓' : 'Swap ✓')) : c.why ? '' : offTable(c) ? 'Mon–Sat only' : ok ? (pull ? 'Pull to today' : c.rest ? 'Move here' : 'Swap') : '';
          const col = c.plan.day ? (c.plan.color || theme.sub) : 'transparent';
          return <button key={c.key} data-testid={'move-day-' + WS[c.k].toLowerCase()} disabled={!ok} aria-pressed={on} onClick={() => setPick(c.key)} style={{ display: 'flex', alignItems: 'center', gap: 12, height: scope === 'every' ? 40 : 52, borderRadius: 10, border: 'none', padding: '0 12px', textAlign: 'left', fontFamily: 'inherit', cursor: ok ? 'pointer' : 'default', background: on ? theme.text : theme.metal, color: on ? theme.black : theme.text, opacity: c.blocked || (offTable(c) && !src) ? 0.45 : 1, boxShadow: src || isMe ? `inset 0 0 0 1px ${theme.border}` : 'none' }}>
            <span style={{ width: 40, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', color: on ? theme.black : theme.sub }}>{WS[c.k]}</span>
            <span style={{ width: 3, height: 26, borderRadius: 2, background: col, flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{label(c)}</span>
              <span style={{ display: scope === 'every' ? 'none' : 'block', fontSize: 11, color: on ? theme.black : theme.sub }}>{c.why || (c.rest ? 'Free day' : 'Planned')}</span></span>
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: on ? theme.black : theme.sub, display: 'flex', alignItems: 'center', gap: 5 }}>{c.logged ? <Tick size={14} color={theme.sub} /> : null}{right}</span>
          </button>;
        })}
      </div>}
      {(shifting || (scope === 'every' && chosen)) && <div data-testid="move-compare" style={{ background: theme.carbon, borderRadius: 10, padding: 8, marginBottom: 8 }}>
        <Strip ctx={ctx} mon={mon} title={shifting ? 'This week now' : 'Every week now'} /><Strip ctx={{ ...ctx, days: res.days, overrides: res.overrides, settings: res.settings || ctx.settings }} mon={mon} title={shifting ? 'This week after' : 'Every week after'} />
      </div>}
      <div style={{ display: 'flex', background: theme.carbon, borderRadius: 9, padding: 4, marginBottom: 10 }}>
        <button data-testid="scope-week" onClick={() => setScope('week')} style={seg(scope === 'week')}>{cyc ? 'This day only' : 'This week only'}</button>
        {cyc ? !pull && <button data-testid="scope-shift" onClick={() => setScope('shift')} style={seg(scope === 'shift')}>{'Shift the cycle'}</button>
          : <button data-testid="scope-every" onClick={() => setScope('every')} style={seg(scope === 'every')}>{'Every week'}</button>}
      </div>
      <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 12 }}>{scope === 'every' ? help + ' Weeks you have already logged stay as they were.' : help}</div>
      <button data-testid="move-apply" disabled={!res} onClick={apply} style={{ width: '100%', height: 48, border: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 12, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: res ? 'pointer' : 'default', background: res ? theme.btn : theme.raised, color: res ? theme.white : theme.muted }}>{btn}</button>
      {cyc && !pull && <button data-testid="move-skip" onClick={() => onApply(skipSession(ctx, date), label(me) + ' skipped')} style={{ width: '100%', height: 44, marginTop: 8, background: 'transparent', border: 'none', color: theme.sub, fontFamily: 'inherit', fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer' }}>{'Skip this session'}</button>}
    </div>
  </Sheet>;
}
