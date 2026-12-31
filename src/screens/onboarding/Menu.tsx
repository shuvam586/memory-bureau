import type { Route } from '../../lib/router.ts';
import { setSettings, useSettings } from '../../lib/settings.ts';

const LINKS: [Route, string][] = [['atlas', 'Atlas'], ['futures', 'Futures'], ['library', 'Sources Library'], ['about', 'About']];

/** The front page has no header, so the rest of the Bureau and the comforts live here. */
export function Menu() {
  const s = useSettings();
  return (
    <>
      <button type="button" className="ob-menu" popoverTarget="ob-sheet">Menu</button>
      <div id="ob-sheet" className="ob-sheet" popover="auto">
        <nav aria-label="Elsewhere in the Bureau"><ul>{LINKS.map(([r, name]) => <li key={r}><a href={`#/${r}`}>{name}</a></li>)}</ul></nav>
        <label>Reduced motion<input type="checkbox" checked={s.reducedMotion} onChange={(e) => setSettings({ reducedMotion: e.target.checked })} /></label>
        <label>Sound<input type="checkbox" checked={s.sound} onChange={(e) => setSettings({ sound: e.target.checked })} /></label>
      </div>
    </>
  );
}
