import type { ReactNode } from 'react';
import './Panel.css';

/** Ruled parchment panel with engraved corners. title renders as h2. Children sit directly in the section, so className may lay them out. */
export function Panel(p: { title?: string; children: ReactNode; className?: string }) {
  return <section className={`bt-panel ${p.className ?? ''}`}>{p.title && <h2 className="bt-panel-title">{p.title}</h2>}{p.children}</section>;
}
