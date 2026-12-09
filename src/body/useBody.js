import React from 'react';
import { bodyOf, heightOk, statesOf, startVals, toMeas, measAt } from './data.js';
import { levels, REF_H } from './engine.js';
import { trainingModel } from './train.js';

// Everything a body screen needs, derived once: the person's figure and height, the timeline, the training split and a function that gives the levels at any point on the timeline.
export function useBodyModel(settings, entries, ctx) {
  const b = bodyOf(settings), sex = b.sex === 'f' ? 'f' : 'm', height = heightOk(b.height) ? b.height : REF_H[sex];
  const states = React.useMemo(() => statesOf(entries), [entries]);
  const m0 = React.useMemo(() => toMeas(startVals(states)), [states]);
  const useTrain = b.on && b.share !== 'typical' && !!ctx;
  const train = React.useMemo(() => useTrain || (b.on && ctx) ? trainingModel(settings, ctx.days, ctx.overrides, ctx.phases, ctx.sessions) : null,
    [b.on, !!ctx, ctx && ctx.sessions, ctx && ctx.days, ctx && ctx.overrides, ctx && ctx.phases, settings && settings.startDate]);
  const split = useTrain && train && train.hasTraining ? train.split : null;
  const ex = Math.max(1, Math.min(4, Math.round(b.exaggerate) || 1));
  // levels at timeline point t (0 = first entry, n-1 = latest); lv0 = the start
  const at = React.useCallback(t => {
    const m = measAt(states, t);
    return { m, lv: levels(sex, height, m, m0, split, ex), lv0: levels(sex, height, m0, m0, split, 1) };
  }, [states, m0, sex, height, split, ex]);
  return { b, sex, height, states, m0, train, split, ex, at, hasHeight: heightOk(b.height) };
}
