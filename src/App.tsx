// Owner: shell agent. Each screen is a lazy default export.
import { Component, lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react';
import type { Health } from '../shared/types.ts';
import { Button, CompassRose } from './instruments/index.tsx';
import { api } from './lib/api.ts';
import { useRoute, type Route } from './lib/router.ts';
import { setSettings, useSettings, type Settings } from './lib/settings.ts';
import { play } from './lib/sound.ts';
import './styles/shell.css';

const screens: Record<Route, LazyExoticComponent<ComponentType>> = {
  '': lazy(() => import('./screens/onboarding/Onboarding.tsx')),
  officer: lazy(() => import('./screens/officer/Officer.tsx')),
  traveller: lazy(() => import('./screens/traveller/Traveller.tsx')),
  atlas: lazy(() => import('./screens/atlas/Atlas.tsx')),
  futures: lazy(() => import('./screens/futures/Futures.tsx')),
  library: lazy(() => import('./screens/library/Library.tsx')),
  about: lazy(() => import('./screens/about/About.tsx')),
};
const NAV: [Route, string][] = [['officer', 'Officer'], ['traveller', 'Traveller'], ['atlas', 'Atlas'], ['futures', 'Futures'], ['library', 'Sources Library'], ['about', 'About']];
const NAME = 'Bureau of Temporal Immigration: 2035';
const COMPACT: Route[] = ['traveller', 'atlas'];
const BARE: Route[] = ['', 'officer']; // in the new look, full screen, with their own small menu

export function App() {
  const { route } = useRoute();
  const S = screens[route], bare = BARE.includes(route);
  const main = useRef<HTMLElement>(null);
  useEffect(() => { document.title = route ? `${NAV.find(([r]) => r === route)![1]} · ${NAME}` : NAME; }, [route]);
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-front', bare); }, [bare]);
  return (
    <>
      <button type="button" className="sh-skip" onClick={() => main.current?.focus()}>Skip to the counter</button>
      {!bare && <Header route={route} />}
      <main ref={main} id="main" tabIndex={-1} className="sh-main">
        <Boundary key={route}>
          <Suspense fallback={!bare ? <Loading /> : <div className="sh-blank" data-paper={!!route || undefined} />}><S /><Arrive /></Suspense>
        </Boundary>
      </main>
      {!bare && <Footer />}
    </>
  );
}

/** Mounts once a screen has loaded: moves focus to its title, except on the very first page of a visit. */
let visited = false;
function Arrive() {
  useEffect(() => {
    if (!visited) { visited = true; return; }
    scrollTo(0, 0);
    const h = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main');
    if (h && !h.hasAttribute('tabindex')) h.tabIndex = -1;
    h?.focus({ preventScroll: true });
  }, []);
  return null;
}

function Loading() {
  return <div className="sh-loading" role="status"><CompassRose size={96} className="sh-loading-rose" /><p>Fetching the file. It was in the other cabinet.</p></div>;
}

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // A screen that failed to download stays failed until the page itself is reloaded.
    const download = /import|fetch|chunk|module/i.test(error.message);
    return (
      <div className="sh-fault" role="alert">
        <h1>This counter has closed unexpectedly</h1>
        <p>{download ? 'The screen did not finish downloading. Check your connection, then reload the page.' : 'Something on this screen broke. The rest of the Bureau is still open. Resetting starts this screen afresh, so an unfinished round here is lost.'}</p>
        <Button kind="primary" onClick={() => (download ? location.reload() : this.setState({ error: null }))}>{download ? 'Reload the page' : 'Reset this screen'}</Button>
      </div>
    );
  }
}

function Header({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route]);
  const compact = COMPACT.includes(route);
  const Name = route ? 'span' : 'h1';
  return (
    <header className="sh-head" data-compact={compact || undefined}>
      <div className="sh-head-in">
        <a className="sh-brand" href="#/" aria-current={route === '' ? 'page' : undefined}>
          <Emblem />
          <Name className="sh-name">Bureau of Temporal Immigration: 2035</Name>
          <Postmark />
        </a>
        <button type="button" className="sh-menu" aria-label="Menu" aria-expanded={open} aria-controls="sh-nav" onClick={() => setOpen(!open)}>
          <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden><path d={open ? 'M2 1 16 13M16 1 2 13' : 'M0 2H18M0 7H18M0 12H18'} stroke="currentColor" strokeWidth="2.2" /></svg>
        </button>
        <nav id="sh-nav" className="sh-nav" data-open={open || undefined} aria-label="Counters">
          {NAV.map(([r, label]) => <a key={r} href={`#/${r}`} aria-current={route === r ? 'page' : undefined}>{label}</a>)}
        </nav>
        <SettingsBox />
      </div>
    </header>
  );
}

const Emblem = () => (
  <svg className="sh-emblem" viewBox="0 0 60 60" aria-hidden>
    <circle cx="30" cy="30" r="28.5" fill="#E3A63B" stroke="#5E3806" strokeWidth="1.5" /><circle cx="30" cy="30" r="23" fill="#FBF5E3" stroke="#5E3806" />
    <circle cx="30" cy="24" r="15" fill="none" stroke="#5E3806" strokeWidth="1.2" /><circle cx="30" cy="30" r="25.7" fill="none" stroke="#5E3806" strokeWidth="2.4" strokeDasharray="1 3.48" />
    <path d="M30 4 34.5 30 30 56 25.5 30Z" fill="#4C1D95" /><path d="M30 4V56L25.5 30Z" fill="#7C5CC4" /><path d="M8 30 30 26.5 52 30 30 33.5Z" fill="#C83E2C" /><circle cx="30" cy="30" r="3" fill="#F0C263" stroke="#5E3806" />
  </svg>
);
/** Violet cancellation mark, struck across the end of the name. */
function Postmark() {
  const id = useId();
  return (
    <svg className="sh-postmark" viewBox="0 0 170 100" aria-hidden>
      <defs><path id={id} d="M50 50m-34 0a34 34 0 1 1 68 0a34 34 0 1 1 -68 0" /></defs>
      <g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" strokeWidth="2.6" /><circle cx="50" cy="50" r="29" strokeWidth="1.4" />
        <path d="M94 28q9-7 18 0t18 0 18 0 18 0M97 42q9-7 18 0t18 0 18 0 14 0M97 56q9-7 18 0t18 0 18 0 14 0M94 70q9-7 18 0t18 0 18 0 18 0" strokeWidth="2.4" /></g>
      <text className="sh-postmark-ring"><textPath href={`#${id}`} textLength="205">ARRIVED BEFORE DEPARTING ✦ </textPath></text>
      <text x="50" y="47" className="sh-postmark-mid">SEEN</text><text x="50" y="62" className="sh-postmark-mid">2035</text>
    </svg>
  );
}

const SWITCHES: [keyof Settings, string, string][] = [
  ['reducedMotion', 'Reduced motion', 'Nothing spins, drifts or slams.'],
  ['extendedTime', 'Extra time', '50% more on every clock. Applies from the next round.'],
  ['sound', 'Sound', 'Stamps, ratchets and one small bell.'],
];
function SettingsBox() {
  const s = useSettings();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); opener.current?.focus(); } };
    addEventListener('pointerdown', away); addEventListener('focusin', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('focusin', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="sh-set" ref={box}>
      <button ref={opener} type="button" className="bt-round" aria-label="Settings" aria-expanded={open} aria-controls="sh-settings" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden className="sh-cog"><path fillRule="evenodd" fill="currentColor" d="M10.3 1h3.4l.6 3 2 .8 2.6-1.7 2.4 2.4-1.7 2.6.8 2 3 .6v3.4l-3 .6-.8 2 1.7 2.6-2.4 2.4-2.6-1.7-2 .8-.6 3h-3.4l-.6-3-2-.8-2.6 1.7-2.4-2.4 1.7-2.6-.8-2-3-.6v-3.4l3-.6.8-2-1.7-2.6 2.4-2.4 2.6 1.7 2-.8ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" /></svg>
      </button>
      {open && (
        <div id="sh-settings" className="sh-pop" role="group" aria-label="Settings">
          <p className="sh-pop-title">Form 7B: Comforts</p>
          {SWITCHES.map(([key, label, note]) => (
            <label key={key} className="sh-switch">
              <span><b>{label}</b><small>{note}</small></span>
              <input type="checkbox" role="switch" checked={s[key]} onChange={(e) => { setSettings({ [key]: e.target.checked }); play('ratchet'); }} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function Footer() {
  const [h, setH] = useState<Health | 'down' | null>(null);
  const check = () => { api.health().then(setH, () => setH('down')); };
  useEffect(check, []);
  return (
    <footer className="sh-foot">
      <p role="status">
        {h === 'down' ? <>The line to the Bureau is down, so new rounds cannot start. <button type="button" className="sh-retry" onClick={check}>Try the line again</button></>
          : h && [
            h.db === 'local' ? 'Local mode: records are kept on this machine.' : 'Records are kept in the shared archive.',
            h.search === 'atlas' ? 'Search reads for meaning.' : h.search === 'local' ? 'Search runs on simple local matching.' : 'Search is out of order, but the shelves can be browsed.',
            h.ai === 'claude' ? 'Gaps in testimony are filled by Claude, an AI.' : 'Gaps in testimony are filled from the records by fixed rules, with no AI.',
          ].join(' ')}
      </p>
      <p>This is a game. No real agency would file things this carefully.</p>
    </footer>
  );
}
