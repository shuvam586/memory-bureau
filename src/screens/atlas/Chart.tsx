import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { FEELINGS, type AtlasNode } from '../../../shared/types.ts';
import { constellation, contour, densityGrid, frameFor, nearest, px, py, radiusFor, readingOrder, shapeOf, step, swarm, type Frame, type Placed } from './geometry.ts';
import { FrameArt } from './FrameArt.tsx';
import { Mark, markVars } from './Glyph.tsx';
import { beliefWords, describe, missOf, truthWords } from './stats.ts';

interface Props {
  all: AtlasNode[]; shown: AtlasNode[]; selected: string | null; landing: boolean; fresh: ReadonlySet<string>;
  moon: boolean; unlocked: boolean; onOpen: (id: string) => void; children?: ReactNode;
}

const reticle = (r: number) => [0, 90, 180, 270].map((a) => {
  const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), i = r + 7, o = r + 18;
  return `M${c * i - s * 3} ${s * i + c * 3}L${c * o} ${s * o}L${c * i + s * 3} ${s * i - c * 3}Z`;
}).join('');

const Star = memo(function Star({ p, r, tab, fresh, selected, landing, halo }: { p: Placed; r: number; tab: boolean; fresh: boolean; selected: boolean; landing: boolean; halo: number }) {
  const n = p.node;
  return <g className={`at-node${fresh ? ' is-fresh' : ''}`} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}
    data-id={n.id} role="button" tabIndex={tab ? 0 : -1} aria-label={describe(n)} aria-pressed={selected} style={markVars(n.fictionScore)}>
    <circle className="at-halo" r={r * 2.7} fill={`url(#at-h-${n.feeling})`} opacity={halo} />
    <circle className="at-focus" r={r + 6} />
    {selected && <g className="at-reticle">
      {landing && <><circle className="at-pulse" r="12" /><circle className="at-pulse at-pulse--2" r="12" /></>}
      <circle r={r + 7} /><path d={reticle(r)} />
    </g>}
    <Mark shape={shapeOf(n.fictionScore)} r={selected ? r + 1 : r} demo={n.isDemo} />
  </g>;
});

/** Share of the peak, and its moonlight: violet dusk rising to pale gold. */
const LEVELS: [number, string][] = [[0.05, '#6F62C4'], [0.12, '#8C6FC0'], [0.22, '#B583AE'], [0.36, '#DDA37F'], [0.52, '#F0C263'], [0.7, '#F8DC93'], [0.87, '#FFF4CF']];
function Moonlight({ f, nodes, placed }: { f: Frame; nodes: AtlasNode[]; placed: Placed[] }) {
  const paths = useMemo(() => {
    const g = densityGrid(nodes);
    if (!g.max) return [];
    return LEVELS.map(([k]) => contour(g, g.max * k)
      .map((ring) => 'M' + ring.map(([x, y]) => `${px(f, x).toFixed(1)} ${py(f, y).toFixed(1)}`).join('L') + 'Z').join(''));
  }, [f, nodes]);
  const sky = useMemo(() => constellation(placed, f.data * 0.12, f.data * 0.62), [f, placed]);
  return <g className="at-moonlight" clipPath="url(#at-disk)">
    {paths.map((d, i) => <path key={i} className="at-iso" d={d} fillRule="evenodd" style={{ fill: LEVELS[i][1], stroke: LEVELS[i][1], transitionDelay: `${250 + i * 90}ms` }} />)}
    <g className="at-lines">{sky.lines.map(([a, b], i) => <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)}</g>
    <g className="at-glints">{sky.stars.map((s) => <path key={s.node.id} transform={`translate(${s.x} ${s.y})`} d="M0 -13L1.3 -1.3L13 0L1.3 1.3L0 13L-1.3 1.3L-13 0L-1.3 -1.3Z" />)}</g>
  </g>;
}

export function Chart({ all, shown, selected, landing, fresh, moon, unlocked, onOpen, children }: Props) {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(null);
  const [moonSeen, setMoonSeen] = useState(moon);
  useEffect(() => { if (moon) setMoonSeen(true); }, [moon]);
  useLayoutEffect(() => {
    const el = box.current!, ro = new ResizeObserver(() => setW(el.clientWidth));
    setW(el.clientWidth); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // On narrow screens the ring runs off both sides like a porthole, so the plot itself can stay large.
  const f = useMemo(() => { const compact = w < 560; return frameFor(Math.round(compact ? w * 1.3 : w), compact); }, [w]);
  const r = radiusFor(all.length, f.compact);
  const placedAll = useMemo(() => (w ? swarm(all, f, r) : []), [all, f, r, w]);
  // Filtering hides points; it never moves the ones that stay.
  const placed = useMemo(() => { const ids = new Set(shown.map((n) => n.id)); return placedAll.filter((p) => ids.has(p.node.id)); }, [placedAll, shown]);
  const order = useMemo(() => readingOrder(placed), [placed]);
  // The open node is drawn last so nothing covers it.
  const drawn = useMemo(() => [...placed].sort((a, b) => Number(a.node.id === selected) - Number(b.node.id === selected)), [placed, selected]);
  const has = (id: string | null) => !!id && placed.some((p) => p.node.id === id);
  const tabId = has(tab) ? tab : has(selected) ? selected : order[0]?.node.id ?? null;
  const tip = hover ? placed.find((p) => p.node.id === hover) ?? null : null;
  const inset = (f.size - w) / 2;

  const local = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect();
    return nearest(placed, e.clientX - b.left, e.clientY - b.top, f.compact ? 24 : 18);
  };
  const onKey = (e: KeyboardEvent) => {
    const id = (e.target as Element).getAttribute('data-id');
    if (!id) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(id); return; }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const to = step(order, id, e.key)?.node.id;
    if (to) { setTab(to); svg.current?.querySelector<SVGGElement>(`[data-id="${CSS.escape(to)}"]`)?.focus(); }
  };

  const halo = placed.length > 250 ? 0.42 : placed.length > 100 ? 0.6 : 0.85;
  return <div className="at-chart" ref={box}>
    {w > 0 && <div className={`at-disk${moon ? ' is-moon' : ''}${all.length > 160 ? ' at-many' : ''}`} style={{ width: f.size, height: f.size, marginLeft: -inset }}>
      <FrameArt f={f} moon={moon} unlocked={unlocked} />
      <svg ref={svg} className="at-data" width={f.size} height={f.size} viewBox={`0 0 ${f.size} ${f.size}`} role="group"
        aria-label={`Chart of ${placed.length} memories. Left to right: what the claim really was, from real to fiction. Bottom to top: what the player believed, from sure it was real to sure it was fiction. Arrow keys move between memories, Enter opens one. The list view has the same data.`}
        onPointerMove={(e) => { if (e.pointerType !== 'touch') setHover(local(e)?.node.id ?? null); }} onPointerLeave={() => setHover(null)}
        onClick={(e) => { const id = local(e)?.node.id ?? (e.target as Element).closest('[data-id]')?.getAttribute('data-id'); if (id) { setTab(id); onOpen(id); } }}
        onKeyDown={onKey} onFocus={(e) => { const id = e.target.getAttribute('data-id'); if (id && e.target.matches(':focus-visible')) { setTab(id); setHover(id); } }} onBlur={() => setHover(null)}
        style={{ cursor: tip ? 'pointer' : undefined }}>
        <defs>
          <clipPath id="at-disk"><circle cx={f.c} cy={f.c} r={f.inner} /></clipPath>
          {FEELINGS.map((q) => <radialGradient key={q} id={`at-h-${q}`}><stop offset=".2" stopColor={`var(--feel-${q})`} stopOpacity=".85" /><stop offset="1" stopColor={`var(--feel-${q})`} stopOpacity="0" /></radialGradient>)}
        </defs>
        {moonSeen && <Moonlight f={f} nodes={shown} placed={placed} />}
        {drawn.map((p) => <Star key={p.node.id} p={p} r={r} halo={halo} tab={p.node.id === tabId} fresh={fresh.has(p.node.id)} selected={p.node.id === selected} landing={landing && p.node.id === selected} />)}
        {tip && <circle className="at-hover" cx={tip.x} cy={tip.y} r={r + 5} />}
      </svg>
      {tip && <div className="at-tip-box" aria-hidden style={{
        left: Math.min(Math.max(tip.x, inset + 120), f.size - inset - 120), top: tip.y,
        transform: `translate(-50%, ${tip.y < 150 ? '16px' : 'calc(-100% - 16px)'})`,
      }}>
        {tip.node.isDemo && <i>Demo memory</i>}
        <b>{beliefWords(tip.node.belief)}</b>
        <span>It was: {truthWords(tip.node.fictionScore).toLowerCase()}</span>
        <span>Missed by {Math.round(missOf(tip.node) * 100)} points. Felt {tip.node.feeling}.</span>
      </div>}
      {children && <div className="at-message">{children}</div>}
    </div>}
  </div>;
}
