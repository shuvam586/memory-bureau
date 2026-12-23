import { useMemo, useState } from 'react';
import { CATEGORY_LABEL, type AtlasNode } from '../../../shared/types.ts';
import { shapeOf } from './geometry.ts';
import { Glyph } from './Glyph.tsx';
import { beliefWords, dateWords, FEELING_WORD, missOf, truthWords } from './stats.ts';

const SORTS = { newest: 'Newest first', miss: 'Furthest from the truth', close: 'Closest to the truth' } as const;
type Sort = keyof typeof SORTS;
export function Table({ nodes, selected, onOpen }: { nodes: AtlasNode[]; selected: string | null; onOpen: (id: string) => void }) {
  const [sort, setSort] = useState<Sort>('newest');
  const rows = useMemo(() => [...nodes].sort((a, b) =>
    (sort === 'newest' ? 0 : (missOf(b) - missOf(a)) * (sort === 'miss' ? 1 : -1)) || b.createdAt.localeCompare(a.createdAt)), [nodes, sort]);
  return <div className="at-table">
    <label className="at-field">Order<select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <div className="at-scroll" tabIndex={0} role="region" aria-label="List of memories, scrollable">
      <table>
        <caption className="at-sr">Every memory on the map, with what the claim was and what the player believed</caption>
        <thead><tr><th scope="col">The player was</th><th scope="col">The claim was</th><th scope="col" className="at-num">Missed by</th><th scope="col">About</th><th scope="col">Filed</th></tr></thead>
        <tbody>{rows.map((n) => <tr key={n.id} className={n.id === selected ? 'is-open' : ''}>
          <th scope="row"><button type="button" data-row={n.id} onClick={() => onOpen(n.id)}><Glyph score={n.fictionScore} shape={shapeOf(n.fictionScore)} demo={n.isDemo} feeling={n.feeling} size={24} /><span>{beliefWords(n.belief)}{n.isDemo && <small> (demo)</small>}</span></button></th>
          <td>{truthWords(n.fictionScore)}</td><td className="at-num">{Math.round(missOf(n) * 100)}</td>
          <td>{CATEGORY_LABEL[n.category]}, {n.originYear}. {FEELING_WORD[n.feeling]}.</td>
          <td>{dateWords(n.createdAt)}, {n.mode === 'officer' ? 'Officer' : 'Traveller'}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
}
