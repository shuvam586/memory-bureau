import { useEffect, useState } from 'react';
import type { Health } from '../../../shared/types.ts';
import { MAX, calibrationPoints } from '../../../shared/scoring.ts';
import { MemoryGlyph, OrbitSlider, Panel, Stamp } from '../../instruments/index.tsx';
import { api } from '../../lib/api.ts';
import './about.css';

export default function About() {
  const [h, setH] = useState<Health | null>(null);
  useEffect(() => { api.health().then(setH, () => {}); }, []);
  return (
    <div className="sh-page sh-about">
      <header className="sh-about-head">
        <div>
          <h1>What this office is for</h1>
          <p className="sh-lede">By 2035, crossing time is routine and forgetting is the side effect. People arrive certain of things that never happened. You work out when they are from, then say whether the memory is real, and how sure you are.</p>
          <p className="sh-lede">Fiction is not the enemy here. It is loved, and it is labelled. The skill being practised is knowing which is which, and admitting when you do not.</p>
        </div>
        <div className="sh-about-stamp" aria-hidden><Stamp rotate={-8}>For recreational use only</Stamp></div>
      </header>

      <Panel title="How an officer is scored">
        <p>Out of {MAX.era + MAX.efficiency + MAX.time + MAX.calibration}, in four parts:</p>
        <dl className="sh-parts">
          <div style={{ flexGrow: MAX.era }}><dt>Era</dt><dd><b>{MAX.era}</b>Within a year is perfect. It falls away from there.</dd></div>
          <div style={{ flexGrow: MAX.calibration }}><dt>Calibration</dt><dd><b>{MAX.calibration}</b>How honest your certainty was.</dd></div>
          <div style={{ flexGrow: MAX.efficiency }}><dt>Thrift</dt><dd><b>{MAX.efficiency}</b>Three answers is the sweet spot. Each one after that costs a little.</dd></div>
          <div style={{ flexGrow: MAX.time }}><dt>Time</dt><dd><b>{MAX.time}</b>Seconds left on the clock. Thrift and time both need answers behind them, so a blind guess earns neither.</dd></div>
        </dl>
        <p>Thrift and time only pay in proportion to your era call, so guessing at speed earns very little. Travellers are scored on their answers (600) and calibration (400).</p>
      </Panel>

      <Honesty />

      <div className="sh-about-cols">
        <Panel title="Where the memories come from">
          <p>Records and rumours carry links to their sources, which you can check in the <a href="#/library">Sources Library</a>. Anything set after 2026 is made up for the game and marked speculative.</p>
          <p>Testimony is marked by who wrote it. <b>Authored</b> was written for the game. <b>Player</b> came from someone in Traveller mode, at least 12 hours ago. <b>Reconstructed</b> was put together on the spot from that era's records, because the stored testimony did not cover your question.</p>
          <p>The Atlas starts with 40 demo nodes, so that it is not an empty sky. They are always labelled demo and can be filtered out. They are not real players.</p>
        </Panel>
        <Panel title="When a machine is writing">
          <p>{h?.ai === 'claude' ? 'On this server, Claude, an AI made by Anthropic, writes the riddles, the verdicts and the reconstructed testimony.' : h?.ai === 'rules' ? 'On this server no AI is connected. Riddles, verdicts and reconstructed testimony are composed from fixed rules.' : 'Riddles, verdicts and reconstructed testimony are written by Claude, an AI made by Anthropic, when it is connected. Otherwise they are composed from fixed rules.'} Each one says which it was.</p>
          <p>Whoever writes them, they may only use records already in the archive. If there is too little to go on, they decline. AI can still get things wrong, so the sources are the last word.</p>
          <p>Notes from travellers are reviewed by Claude before anyone else sees them. With no reviewer connected, they are held back. Moderation is not perfect, and something odd may get through.</p>
        </Panel>
        <Panel title="What we keep">
          <p>No accounts, no names, no email. Your settings stay in this browser.</p>
          <p>A finished round is saved as one anonymous point: the case, your guess, your certainty, the feeling, the score and the time. Traveller answers are saved too, if at least three fit the year, and your optional note with them. Held testimonies are deleted after 7 days.</p>
          <p>Please do not write anything private in a note or a question. With AI connected, that text is sent to it.</p>
        </Panel>
        <Panel title="Getting around">
          <ul className="sh-keys">
            <li><kbd>Tab</kbd> moves between controls. Focus is ringed in violet.</li>
            <li><kbd>←</kbd> <kbd>→</kbd> turn a dial or nudge a needle. <kbd>Enter</kbd> asks the question on a dial.</li>
            <li><kbd>Page Up</kbd> <kbd>Page Down</kbd> move ten at a time. <kbd>Home</kbd> <kbd>End</kbd> go to the ends.</li>
          </ul>
          <p>Settings, the gear at the top, has reduced motion, 50% extra time and sound. Truth is always shown by shape as well as colour:</p>
          <p className="sh-shapes"><span><MemoryGlyph fictionScore={0} size={20} />Real</span><span><MemoryGlyph fictionScore={0.5} size={20} />Partly true</span><span><MemoryGlyph fictionScore={1} size={20} />Fiction</span></p>
        </Panel>
      </div>
      <p className="sh-about-end">This is a game. The Bureau of Temporal Immigration is not a real agency, issues no real papers, and has no connection with any government, past, present or pending.</p>
    </div>
  );
}

const W = 420, H = 230, L = 46, B = 34;
const px = (c: number) => L + ((c - 0.5) / 0.5) * (W - L - 14);
const py = (v: number) => 14 + (1 - v / MAX.calibration) * (H - B - 14);
const curve = (truth: 0 | 1) => Array.from({ length: 51 }, (_, i) => { const c = 0.5 + i / 100; return `${i ? 'L' : 'M'}${px(c).toFixed(1)} ${py(calibrationPoints(c, truth)).toFixed(1)}`; }).join('');

/** Try it: what a stated certainty pays when right, and when wrong. */
function Honesty() {
  const [c, setC] = useState(0.8);
  const right = calibrationPoints(c, 1), wrong = calibrationPoints(c, 0);
  const pct = Math.round(c * 100);
  const mean = Math.round(calibrationPoints(c, 1) * 0.6 + calibrationPoints(c, 0) * 0.4);
  return (
    <Panel title="Why an honest shrug beats a confident mistake">
      <div className="sh-honest">
        <div>
          <p>Say 50% and you get {calibrationPoints(0.5, 1)} of {MAX.calibration} either way. Say 100% and be wrong, and you get {calibrationPoints(1, 0)}. The gap between a careful right answer and a boastful one is small. The gap between two wrong answers is enormous.</p>
          <OrbitSlider value={c} onChange={setC} />
        </div>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`At ${pct} percent sure you earn ${right} points if right and ${wrong} if wrong.`}>
            <g stroke="#7A4A08" strokeWidth=".8" opacity=".45">{[0, 100, 200, 300].map((v) => <path key={v} d={`M${L} ${py(v)}H${W - 14}`} />)}</g>
            <g className="sh-ax">{[0, 100, 200, 300].map((v) => <text key={v} x={L - 8} y={py(v) + 5} textAnchor="end">{v}</text>)}{[50, 75, 100].map((v) => <text key={v} x={px(v / 100)} y={H - 10} textAnchor={v === 100 ? 'end' : v === 50 ? 'start' : 'middle'}>{v}% sure</text>)}</g>
            <path d={curve(1)} fill="none" stroke="#4C1D95" strokeWidth="4" /><path d={curve(0)} fill="none" stroke="#C83E2C" strokeWidth="4" strokeDasharray="9 5" />
            <path d={`M${px(c)} 14V${H - B}`} stroke="#151C28" strokeWidth="1.5" />
            <circle cx={px(c)} cy={py(right)} r="7" fill="#4C1D95" stroke="#FFFBEE" strokeWidth="2" />
            <path d={`M${px(c)} ${py(wrong) - 9}l9 9-9 9-9-9z`} fill="#C83E2C" stroke="#FFFBEE" strokeWidth="2" />
          </svg>
          <p className="sh-honest-read" aria-hidden><span data-k="right"><b>{right}</b> if you are right</span><span data-k="wrong"><b>{wrong}</b> if you are wrong</span></p>
          <p>If you are really right about 6 times in 10, saying {pct}% earns {mean} on average. {pct === 60 ? 'That is the best there is: the needle and the truth agree.' : 'Saying 60% would earn 228, the most possible.'}</p>
        </div>
      </div>
    </Panel>
  );
}
