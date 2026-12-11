import React from 'react';
import { DEFAULT_PROGRAM_DAYS, PHASE_SUMMARIES } from './constants.js';
import { loadFromStorage, saveToStorage, getToday, sinceOf } from './utils.js';
import { theme } from './theme.js';
import { Onboarding } from './components/Onboarding.jsx';
import { Icon } from './components/ui.jsx';
import { ProgramScreen } from './screens/ProgramScreen.jsx';
import { LogScreen } from './screens/LogScreen.jsx';
import { ProgressScreen } from './screens/ProgressScreen.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { RestDock } from './components/log/Docks.jsx';
import { Welcome } from './components/Welcome.jsx';
import { WhatsNew } from './components/WhatsNew.jsx';
import { InfoButton, InfoSheet } from './components/InfoSheet.jsx';
import { Intro } from './components/Intro.jsx';
import { unseenReleases, RELEASES, APP_VERSION as RELEASE_VERSION } from './release.js';
import { consistency } from './progress.js';
import { dayPlan } from './log.js';
import { getMeta, setMeta, takeSnapshot, persistStorage, todayKey } from './backup.js';

const TABS = [{ id: 'log', label: 'Log', icon: 'sessions' }, { id: 'program', label: 'Program', icon: 'program' }, { id: 'progress', label: 'Progress', icon: 'progress' }];

export function App() {
  const [ready, setReady] = React.useState(false), [settings, setSettings] = React.useState(null), [sessions, setSessions] = React.useState({}), [rides, setRides] = React.useState({});
  const [days, setDays] = React.useState(DEFAULT_PROGRAM_DAYS), [overrides, setOverrides] = React.useState({}), [phases, setPhases] = React.useState(PHASE_SUMMARIES);
  const [draft, setDraft] = React.useState({}), [notes, setNotes] = React.useState({}), [welcome, setWelcome] = React.useState(false), [news, setNews] = React.useState(null), [hist, setHist] = React.useState(false); const [intro, setIntro] = React.useState(false); const [info, setInfo] = React.useState(false);
  // The app opens on Log (there is no Home tab any more).
  const [tab, setTab] = React.useState('log'), [showSettings, setShowSettings] = React.useState(false);
  // Rest timer: an end-time clock, so the display is right even after the phone slept.
  const [rest, setRest] = React.useState(null), [, setNow] = React.useState(0);
  // The docks sit exactly on top of the tab bar: measure the bar instead of guessing its height (it differs by phone and safe area).
  const tabRef = React.useRef(null), [tabH, setTabH] = React.useState(56);
  React.useLayoutEffect(() => {
    const el = tabRef.current; if (!el) return;
    const m = () => { const h = Math.round(el.getBoundingClientRect().height); if (h > 0) setTabH(h); };
    m(); let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(m); ro.observe(el); }
    window.addEventListener('resize', m);
    return () => { window.removeEventListener('resize', m); ro && ro.disconnect(); };
  }, [ready, !!settings]);
  const dockBottom = Math.max(0, tabH - 1);

  React.useEffect(() => {
    (async () => {
      const s = await loadFromStorage('settings:user'), ses = (await loadFromStorage('data:sessions')) || {}, rid = (await loadFromStorage('data:rides')) || {};
      const d = (await loadFromStorage('program:days')) || DEFAULT_PROGRAM_DAYS, ov = (await loadFromStorage('program:overrides')) || {}, ph = (await loadFromStorage('program:phases')) || PHASE_SUMMARIES;
      const dft = (await loadFromStorage('session:draft')) || {}, nt = (await loadFromStorage('data:exerciseNotes')) || {};
      setSettings(s); setSessions(ses); setRides(rid); setDays(d); setOverrides(ov); setPhases(ph); setDraft(dft); setNotes(nt); setReady(true);
      // First open of the day: keep a snapshot, ask the browser not to evict our storage, and show the welcome card (not in automated browsers unless asked with #welcome).
      // What's new: once per version, the first time the app opens after an update (not in automated browsers unless asked with #whatsnew; a new install records the version when onboarding finishes, so it skips this).
      if (s && /intro/.test(location.search + location.hash)) setIntro(true);
      if (s) { const rel = unseenReleases(getMeta().seenVersion), forcedN = /whatsnew/.test(location.search + location.hash); if (rel.length && (forcedN || !navigator.webdriver)) setNews(rel); }
      if (s) { persistStorage(); takeSnapshot(); const forced = /welcome/.test(location.search + location.hash); if (getMeta().lastWelcomeDate !== todayKey() && (forced || !navigator.webdriver)) setWelcome(true); }
    })();
  }, []);
  React.useEffect(() => { ready && saveToStorage('session:draft', draft); }, [draft, ready]);

  const saveNotes = async n => { setNotes(n); await saveToStorage('data:exerciseNotes', n); };
  const saveAllSessions = async n => { setSessions(n); await saveToStorage('data:sessions', n); };
  const saveSession = async (k, v) => { const n = { ...sessions, [k]: v }; setSessions(n); await saveToStorage('data:sessions', n); };
  const saveRide = async (k, v) => { const n = { ...rides, [k]: v }; setRides(n); await saveToStorage('data:rides', n); };
  const view = React.useMemo(() => settings ? { ...settings, since: sinceOf(settings, sessions, rides) } : settings, [settings, sessions, rides]);
  const saveSettings = async s => { setSettings(s); await saveToStorage('settings:user', s); };
  const saveDays = async d => { setDays(d); await saveToStorage('program:days', d); };
  const saveOverrides = async o => { setOverrides(o); await saveToStorage('program:overrides', o); };
  const savePhases = async p => { setPhases(p); await saveToStorage('program:phases', p); };

  // Sounds: 'tick' = one short beep (countdown), 'chime' = the three-tone finish, 'soft' = one low beep (upper edge of a hold). One shared audio context.
  const audio = React.useRef(null);
  const beep = React.useCallback((kind = 'chime') => {
    try {
      const vol = Math.max(0, Math.min(1, ((settings && settings.beepVolume) ?? 40) / 100)); if (vol <= 0) return;
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      const c = audio.current || (audio.current = new Ctx()); if (c.state === 'suspended' && c.resume) c.resume();
      const seq = kind === 'tick' ? [[1000, 0, 0.08, 0.9]] : kind === 'soft' ? [[660, 0, 0.14, 0.7]] : [[880, 0, 0.12, 1], [880, 0.15, 0.12, 1], [1320, 0.3, 0.35, 1]];
      seq.forEach(([f, at, len, k]) => {
        const o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(vol * k, c.currentTime + at); g.gain.exponentialRampToValueAtTime(1e-3, c.currentTime + at + len); o.start(c.currentTime + at); o.stop(c.currentTime + at + len + 0.05);
      });
    } catch (e) {}
  }, [settings]);

  const remaining = rest ? (rest.paused ? rest.left : Math.max(0, Math.ceil((rest.end - Date.now()) / 1000))) : 0;
  React.useEffect(() => {
    if (!rest || rest.paused) return;
    const h = setInterval(() => setNow(n => n + 1), 250), vis = () => setNow(n => n + 1);
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(h); document.removeEventListener('visibilitychange', vis); };
  }, [rest && rest.end, rest && rest.paused]);
  // Countdown: a tick at 5, 4, 3, 2 and 1 seconds left, then the chime at 0. Each second ticks once; a late wake-up skips the missed ones.
  const ticked = React.useRef({ end: 0, done: {} });
  React.useEffect(() => {
    if (!rest || rest.paused) return;
    if (ticked.current.end !== rest.end) ticked.current = { end: rest.end, done: {} };
    if (remaining <= 0) { beep('chime'); setRest(null); return; }
    if (remaining <= 5 && !ticked.current.done[remaining]) { ticked.current.done[remaining] = 1; beep('tick'); }
  });
  const startRest = (sec, next) => setRest({ end: Date.now() + sec * 1000, total: sec, paused: false, left: sec, next: next || null });
  const skipRest = () => setRest(null);
  const adjustRest = d => setRest(r => { if (!r) return r; const cur = r.paused ? r.left : Math.max(0, Math.ceil((r.end - Date.now()) / 1000)), nl = Math.max(0, cur + d); return { ...r, end: Date.now() + nl * 1000, left: nl, total: Math.max(r.total, nl) }; });
  const pauseRest = () => setRest(r => { if (!r) return r; if (r.paused) return { ...r, paused: false, end: Date.now() + r.left * 1000 }; return { ...r, paused: true, left: Math.max(0, Math.ceil((r.end - Date.now()) / 1000)) }; });

  // Optional: keep the screen on during a workout (Screen Wake Lock, where the browser supports it).
  const keepAwake = !!(settings && settings.keepAwake) && tab === 'log';
  React.useEffect(() => {
    if (!keepAwake || !('wakeLock' in navigator)) return;
    let lock = null, dead = false;
    const get = async () => { try { lock = await navigator.wakeLock.request('screen'); if (dead) lock.release(); } catch (e) {} };
    const vis = () => { if (document.visibilityState === 'visible') get(); };
    get(); document.addEventListener('visibilitychange', vis);
    return () => { dead = true; document.removeEventListener('visibilitychange', vis); try { lock && lock.release(); } catch (e) {} };
  }, [keepAwake]);

  if (!ready) return <div style={{ minHeight: '100vh', background: theme.black, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: theme.font }}><div style={{ fontSize: 11, fontFamily: theme.font, letterSpacing: '0.2em', color: theme.muted, textTransform: 'uppercase' }}>{'Loading'}</div></div>;
  if (!settings) return <Onboarding onComplete={async (s, prog) => { if (prog) { await saveDays(prog.days); await savePhases(prog.phases); await saveOverrides({}); } setMeta({ lastWelcomeDate: todayKey(), seenVersion: RELEASE_VERSION, introSeen: true }); if (!navigator.webdriver || /intro/.test(location.search + location.hash)) setIntro(true); setSettings(s); }} />;

  return <div style={{ minHeight: '100vh', background: theme.black, fontFamily: theme.font, width: '100%', position: 'relative', display: 'flex', flexDirection: 'column' }}>
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 40, background: 'rgba(11,11,12,0.94)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '10px 16px', height: 56 }}>
      <InfoButton onClick={() => setInfo(true)} />
      <button aria-label="Settings" onClick={() => setShowSettings(true)} style={{ background: theme.metal, border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="gear" size={20} color={theme.sub} /></button>
    </div>
    <div style={{ flex: 1, overflowY: tab === 'progress' ? 'visible' : 'auto', paddingBottom: 80, paddingTop: 56 }}>
      {tab === 'log' && <LogScreen settings={view} sessions={sessions} rides={rides} days={days} overrides={overrides} phases={phases} draft={draft} setDraft={setDraft} onSaveSession={saveSession} onSaveAllSessions={saveAllSessions} onSaveRide={saveRide} onSaveOverrides={saveOverrides} onSaveDays={saveDays} onSaveSettings={saveSettings} notes={notes} onSaveNotes={saveNotes} startRest={startRest} skipRest={skipRest} restActive={!!rest} beep={beep} dockBottom={dockBottom} onOpenProgress={() => setTab('progress')} />}
      {tab === 'program' && <ProgramScreen settings={view} sessions={sessions} rides={rides} days={days} overrides={overrides} onSaveDays={saveDays} onSaveOverrides={saveOverrides} phases={phases} onSavePhases={savePhases} onSaveSettings={saveSettings} onOpenSettings={() => setShowSettings(true)} dockBottom={dockBottom} restActive={!!rest} />}
      {tab === 'progress' && <ProgressScreen settings={view} sessions={sessions} rides={rides} days={days} overrides={overrides} phases={phases} notes={notes} onSaveSettings={saveSettings} onOpenProgram={() => setTab('program')} onOpenSettings={() => setShowSettings(true)} />}
      {rest && tab !== 'log' && <div style={{ height: 190 }} />}
    </div>
    {rest && <RestDock bottom={dockBottom} remaining={remaining} total={rest.total} paused={rest.paused} next={rest.next} onAdjust={adjustRest} onPause={pauseRest} onSkip={skipRest} />}
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}><defs><linearGradient id="ffTab" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stopColor="#D61F35" /><stop offset=".5" stopColor="#F0402F" /><stop offset="1" stopColor="#F5622A" /></linearGradient></defs></svg>
    <div ref={tabRef} style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 40, background: 'linear-gradient(180deg,#14161A,#0C0D0F)', borderTop: `1px solid ${theme.border}`, display: 'flex', paddingBottom: 'env(safe-area-inset-bottom,8px)' }}>
      {TABS.map(t => { const on = tab === t.id; return <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', padding: '10px 4px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, position: 'relative' }}>
        <Icon name={t.icon} size={22} strokeWidth={on ? 2.4 : 2} color={on ? 'url(#ffTab)' : theme.muted} />
        <span style={{ fontSize: 9, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.08em', textTransform: 'uppercase', ...(on ? { backgroundImage: theme.cta, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent' } : { color: theme.muted }) }}>{t.label}</span>
      </button>; })}
    </div>
    {showSettings && <SettingsModal settings={view} data={{ days, phases, sessions, rides }} onSave={saveSettings} onClose={() => setShowSettings(false)} onReplayIntro={() => { setShowSettings(false); setIntro(true); }} onHistory={() => { setShowSettings(false); setHist(true); }} />}
    {info && <InfoSheet tab={tab} onClose={() => setInfo(false)} />}
    {intro && <Intro onDone={() => setIntro(false)} />}
    {hist && <WhatsNew history releases={RELEASES.slice(0, 12)} onDone={() => setHist(false)} />}
    {news && <WhatsNew releases={news} onSettings={() => setShowSettings(true)} onDone={() => { setMeta({ seenVersion: RELEASE_VERSION }); setNews(null); }} />}
    {welcome && <Welcome settings={view} cons={consistency({ settings: view, days, overrides, phases, sessions, rides })} plan={dayPlan(getToday(), { settings: view, days, overrides, phases, sessions })} today={todayKey()} onDone={() => setWelcome(false)} />}
  </div>;
}
