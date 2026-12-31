import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { Mode } from '../stages.ts';

// Each cue sits in a dark well with a thin brass lip, like the hub of the compass.
const MODES: { mode: Mode; name: string; does: string; cue: ReactNode }[] = [
  { mode: 'officer', name: 'Officer', does: 'Question a traveller, name their year', cue: (
    <>
      <path d="M28.6 28.6 35.6 35.6" stroke="#d8562a" strokeWidth="5" />
      <circle cx="21.4" cy="21.4" r="8.6" fill="#0c5f4e" stroke="#f4eadb" strokeWidth="2.6" />
      <path d="M17 20.4a5 5 0 0 1 4-3.6" stroke="#bfe0d5" strokeWidth="1.8" />
    </>
  ) },
  { mode: 'traveller', name: 'Traveller', does: 'Answer questions, try to be believed', cue: (
    <>
      <path d="M19.6 17.4v-2.6q0-2 2-2h4.8q2 0 2 2v2.6" stroke="#f4eadb" strokeWidth="2.4" />
      <rect x="12.4" y="17.4" width="23.2" height="16.6" rx="3" fill="#d8562a" stroke="#f4eadb" strokeWidth="2.4" />
      <path d="M18.4 18.6v14.2M29.6 18.6v14.2" stroke="#f4eadb" strokeWidth="1.8" />
    </>
  ) },
];

export function ModePicker({ shown, onPick }: { shown: boolean; onPick: (m: Mode) => void }) {
  const [landed, setLanded] = useState(false); // the stagger must not hold up hover and press later
  useEffect(() => { if (!shown) return setLanded(false); const t = setTimeout(() => setLanded(true), 1100); return () => clearTimeout(t); }, [shown]);
  return (
    <div className="cp-modes" data-shown={shown || undefined} data-entering={(shown && !landed) || undefined}>
      {MODES.map((m, i) => (
        <button key={m.mode} type="button" className="cp-mode" style={{ '--i': i } as CSSProperties} onClick={() => onPick(m.mode)}>
          <svg viewBox="0 0 48 48" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="24" cy="24" r="21.4" fill="#17131b" stroke="#c9974c" strokeWidth="1.8" />
            {m.cue}
          </svg>
          <span><b>{m.name}</b> <span>{m.does}</span></span>
        </button>
      ))}
    </div>
  );
}
