import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.jsx';
import { dlog, installErrorLog, logText } from './backup.js';

installErrorLog();

// If the app ever fails to draw, show what went wrong (and keep it in the diagnostics log) instead of a black screen.
class Boundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { dlog('crash: ' + (err && err.message) + ' | ' + String(info && info.componentStack).split('\n').slice(0, 4).join(' ').slice(0, 200)); }
  render() {
    const e = this.state.err; if (!e) return this.props.children;
    return <div role="alert" data-testid="crash" style={{ minHeight: '100vh', background: '#0B0B0C', color: '#eee', padding: 20, fontFamily: 'system-ui,sans-serif' }}>
      <h2 style={{ margin: '0 0 8px' }}>{'Something went wrong'}</h2>
      <div style={{ fontSize: 13, color: '#aaa', marginBottom: 12 }}>{'Your workouts are safe. Take a screenshot of this and send it over.'}</div>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, background: '#16161a', padding: 12, borderRadius: 10 }}>{String(e && e.stack || e).slice(0, 900) + '\n\n' + logText()}</pre>
      <button onClick={() => location.reload()} style={{ marginTop: 12, padding: '12px 18px', fontSize: 15, fontWeight: 800, borderRadius: 10, border: 'none' }}>{'Reload'}</button>
    </div>;
  }
}

const reactRoot = ReactDOM.createRoot(document.getElementById('root'));
reactRoot.render(<Boundary><App /></Boundary>);

// Installable app support (icon and name from the manifest). Skipped on file:// and in automated test browsers.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !navigator.webdriver) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
