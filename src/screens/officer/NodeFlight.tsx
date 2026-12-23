import type { CSSProperties } from 'react';
import type { AtlasNode } from '../../../shared/types.ts';

// A small chart of the Atlas: x = how fictional the claim was, y = how fictional the officer said it was.
const L = 54, T = 26, S = 210;
const px = (f: number) => L + f * S;
const py = (b: number) => T + (1 - b) * S;

export function NodeFlight({ node }: { node: AtlasNode }) {
  const x = px(node.fictionScore), y = py(node.belief);
  const gap = Math.abs(node.belief - node.fictionScore);
  const kind = node.fictionScore > 0.75 ? 'fiction' : node.fictionScore < 0.25 ? 'real' : 'partial';
  const where = gap <= 0.2 ? 'close to the calibrated line' : gap <= 0.5 ? 'a little off the calibrated line' : 'deep in the Mandela zone';
  return (
    <figure className="of-flight">
      <svg viewBox="0 0 300 290" role="img" aria-label={`Your node in the Memory Atlas, ${where}. The claim was ${Math.round(node.fictionScore * 100)}% fiction, and you gave it a ${Math.round(node.belief * 100)}% chance of being fiction.`}>
        <defs>
          <clipPath id="of-fl-clip"><rect x={L} y={T} width={S} height={S} /></clipPath>
          <linearGradient id="of-fl-mem" gradientUnits="userSpaceOnUse" x1={L} x2={L + S} y1="0" y2="0"><stop stopColor="var(--mem-real)" /><stop offset=".5" stopColor="var(--mem-partial)" /><stop offset="1" stopColor="var(--mem-fiction)" /></linearGradient>
        </defs>
        <g clipPath="url(#of-fl-clip)" className="of-fl-rings">
          {[35, 70, 105, 140].map((r) => <circle key={r} cx={L + S / 2} cy={T + S / 2} r={r} />)}
          <path className="of-fl-band" d={`M${px(0)} ${py(0)}L${px(1)} ${py(1)}`} />
        </g>
        <rect className="of-fl-frame" x={L} y={T} width={S} height={S} />
        <path className="of-fl-diag" d={`M${px(0)} ${py(0)}L${px(1)} ${py(1)}`} />
        <path className="of-fl-axis" stroke="url(#of-fl-mem)" d={`M${L} ${T + S + 5}L${L + S} ${T + S + 5}`} />
        <text x={L} y={T + S + 24}>Was real</text>
        <text x={L + S} y={T + S + 24} textAnchor="end">Was fiction</text>
        <text transform={`translate(${L - 24} ${T + S}) rotate(-90)`}>Said real</text>
        <text transform={`translate(${L - 24} ${T}) rotate(-90)`} textAnchor="end">Said fiction</text>
        {gap > 0.06 && <path className="of-fl-gap" d={`M${x} ${y}L${x} ${py(node.fictionScore)}`} />}
        <g className="of-fl-node" style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties}>
          <circle className="of-fl-halo" r="17" fill={`var(--feel-${node.feeling})`} />
          {kind === 'fiction' ? <path d="M0-9 9 0 0 9-9 0Z" fill="var(--mem-fiction)" />
            : <><circle r="8" fill={kind === 'real' ? 'var(--mem-real)' : 'var(--parchment-light)'} stroke={kind === 'partial' ? 'var(--mem-partial)' : 'none'} strokeWidth="2" />
              {kind === 'partial' && <path d="M0-8A8 8 0 0 0 0 8Z" fill="var(--mem-partial)" />}</>}
        </g>
      </svg>
      <figcaption>Filed in the Memory Atlas, {where}.</figcaption>
    </figure>
  );
}
