import { useEffect, useState, type CSSProperties } from 'react';
import { Astrolabe, CompassRose, MemoryGlyph } from '../../instruments/index.tsx';
import { api } from '../../lib/api.ts';
import type { Route } from '../../lib/router.ts';
import { useSettings } from '../../lib/settings.ts';
import './landing.css';

// Shown only if the archive cannot be reached. These are ours too.
const SPARE = [
  'I was sure of it. That was the first clue.',
  'You can be wrong here. Just say how sure you are.',
  'Everyone remembers it. Nobody was there.',
  'He brought the song with him and left the year behind.',
];
const DOORS: { route: Route; name: string; note: string; icon: string }[] = [
  { route: 'officer', name: 'Officer', note: 'Ask.', icon: 'M20 6a13 13 0 1 0 .01 0M20 10a9 9 0 1 0 .01 0M29.5 28.5 41 40M31.5 26.5 43 38M16 17Q20 11 24 17M20 21V22' },
  { route: 'traveller', name: 'Traveller', note: 'Answer.', icon: 'M7 16H41V39H7ZM17 16V9H31V16M13 16V39M35 16V39M24 22 26 26 30 27.5 26 29 24 33 22 29 18 27.5 22 26Z' },
  { route: 'atlas', name: 'Atlas', note: 'Look up.', icon: 'M24 4a20 20 0 1 0 .01 0M10 34 38 12M15 23a2.5 2.5 0 1 0 .01 0M24 17a2.5 2.5 0 1 0 .01 0M33 26 36 29 33 32 30 29ZM22 30 24.5 32.5 22 35 19.5 32.5ZM17 24 22 21M26 20 32 27' },
  { route: 'futures', name: 'Futures', note: 'Look out.', icon: 'M24 44V26M24 26C24 16 12 18 9 8M24 26V5M24 26C24 16 36 18 39 8M5 12 9 5 13 11M20 9 24 2 28 9M35 11 39 5 43 12M16 44H32' },
];
// x%, y%, truth, size, seconds, halo
const DRIFT: [number, number, number, number, number, string][] = [
  [6, 14, 0, 15, 34, 'warm'], [38, 9, 1, 13, 41, 'uneasy'], [47, 30, 0.5, 16, 37, 'funny'], [3, 62, 1, 17, 45, 'nostalgic'], [44, 72, 0, 12, 39, 'warm'],
  [30, 92, 0.5, 14, 33, 'uneasy'], [56, 6, 0, 16, 47, 'nostalgic'], [62, 88, 1, 15, 36, 'funny'], [94, 10, 0.5, 15, 43, 'warm'], [96, 78, 0, 17, 38, 'uneasy'],
  [52, 52, 1, 12, 49, 'warm'], [22, 4, 0, 11, 42, 'funny'], [14, 88, 0, 13, 46, 'nostalgic'], [88, 94, 1, 13, 40, 'nostalgic'],
];

export default function Landing() {
  const { reducedMotion } = useSettings();
  const [lines, setLines] = useState(SPARE);
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => { api.landing().then((r) => { if (r.lines.length) { setLines(r.lines); setI(Math.floor(Math.random() * r.lines.length)); } }, () => {}); }, []);
  useEffect(() => {
    if (held || reducedMotion) return;
    const t = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % lines.length); }, 7000);
    return () => clearInterval(t);
  }, [held, reducedMotion, lines]);
  const still = held || reducedMotion;
  return (
    <div className="sh-land" data-still={still || undefined}>
      <div className="sh-land-astro" aria-hidden><Astrolabe spin={!still} /></div>
      <CompassRose size={108} className="sh-land-rose" />
      <div className="sh-land-drift" aria-hidden>
        {DRIFT.map(([x, y, f, size, s, halo], n) => (
          <span key={n} style={{ left: `${x}%`, top: `${y}%`, '--s': `${s}s`, '--d': `${-n * 5.3}s`, '--halo': `var(--feel-${halo})`, '--dx': `${n % 2 ? -34 : 30}px`, '--dy': `${n % 3 ? 26 : -30}px` } as CSSProperties}><MemoryGlyph fictionScore={f} size={size} /></span>
        ))}
      </div>
      <div className="sh-land-in">
        <blockquote className="sh-land-line"><p key={`${i}-${lines.length}`}>{lines[i]}</p></blockquote>
        <div className="sh-land-ctl">
          {!reducedMotion && <button type="button" onClick={() => setHeld(!held)}>{held ? 'Let it drift' : 'Hold still'}</button>}
          <button type="button" onClick={() => setI((i + 1) % lines.length)}>Another memory</button>
        </div>
        <nav className="sh-doors" aria-label="Choose a counter">
          {DOORS.map((d) => (
            <a key={d.route} href={`#/${d.route}`} className="sh-door" data-door={d.route}>
              <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><path d={d.icon} /></svg>
              <span><b>{d.name}</b><small>{d.note}</small></span>
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
