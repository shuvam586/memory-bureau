import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { readHistory } from '../../officer/history.ts';
import type { Mode } from '../stages.ts';
import { code128 } from './barcode.ts';
import { Foil } from './Foil.tsx';
import { idNumber, readIdentity } from './identity.ts';
import { Portrait } from './Portrait.tsx';
import './idcard.css';

const SHUT_MS = 200;
interface Row { key: string; label: string; value: string; note?: string }
interface File { status: string; counter: string; title: string; rows: Row[]; first?: boolean }
interface Props { mode: Mode; open: boolean; issued: string; reduced: boolean; onEnter: () => void; onBack: () => void }

/** Only what is really known: an officer's rounds from this browser, or the terms of a crossing. The first row is the bright one. */
function record(mode: Mode): File {
  if (mode === 'traveller') {
    return { status: 'In transit', counter: 'Departures', title: 'Crossing info', rows: [
      { key: 'year', label: 'Origin year', value: 'Set at border' },
      { key: 'to', label: 'Destination', value: '2035' },
      { key: 'memory', label: 'Memory to declare', value: '1' },
      { key: 'questions', label: 'Questions', value: '5' },
    ] };
  }
  const { best, rounds } = readHistory();
  if (!rounds.length && !best) {
    return { status: 'First day', counter: 'Arrivals', title: 'Service record', first: true, rows: [
      { key: 'next', label: 'First case', value: 'Ready to open' },
      { key: 'cases', label: 'Cases closed', value: '0' },
      { key: 'best', label: 'Perfect score', value: '1000' },
    ] };
  }
  return { status: 'On duty', counter: 'Arrivals', title: 'Service record', rows: [
    { key: 'best', label: 'Best score', value: `${best}`, note: '/1000' },
    ...rounds.slice(0, 3).map((r) => ({ key: r.id, label: `Case ${r.caseNo.split('/').pop()}`, note: r.off === 0 ? 'exact year' : `${r.off} yr off`, value: `${r.total}` })),
  ] };
}

/** Mounted and painted while still shut, so that opening it is only a matter of moving finished layers. */
export function IdCard({ mode, open, issued, reduced, onEnter, onBack }: Props) {
  const [me] = useState(readIdentity);
  const file = useMemo(() => record(mode), [mode, open]);
  const [shutting, setShutting] = useState(false);
  const number = idNumber(me), bars = useMemo(() => code128(number), [number]);
  const title = useRef<HTMLHeadingElement>(null), card = useRef<HTMLElement>(null), tilt = useRef<HTMLDivElement>(null), band = useRef<HTMLElement>(null), sheen = useRef<HTMLElement>(null);
  const seal = useRef<HTMLCanvasElement>(null), guilloche = useRef<HTMLCanvasElement>(null);
  const back = useRef(onBack);
  back.current = onBack;

  useLayoutEffect(() => (open ? () => setShutting(true) : undefined), [open]);
  useEffect(() => {
    if (!shutting) return;
    if (open) { setShutting(false); return; }
    const t = setTimeout(() => setShutting(false), SHUT_MS);
    return () => clearTimeout(t);
  }, [shutting, open]);
  useEffect(() => {
    if (!open) return;
    title.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); back.current(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);

  useLayoutEffect(() => {
    const el = card.current!;
    const aim = () => {
      const lifted = [...el.querySelectorAll<HTMLElement>('.id-plate, .id-frame, .id-seal')];
      const from = lifted.map((e) => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2; for (let n: HTMLElement | null = e; n && n !== el; n = n.offsetParent as HTMLElement | null) { x -= n.offsetLeft; y -= n.offsetTop; } return [x, y]; });
      lifted.forEach((e, i) => e.style.setProperty('--o', `${from[i][0]}px ${from[i][1]}px`));
    };
    aim();
    const watch = new ResizeObserver(aim);
    watch.observe(el);
    return () => watch.disconnect();
  }, [file]);

  // The card leans towards the pointer or with the phone, and breathes when left alone. x and y are -1 to 1.
  useEffect(() => {
    if (reduced || !open) return;
    let raf = 0, x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, held = -1e9, last = 0, rest: [number, number] | null = null;
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    const point = (e: PointerEvent) => { tx = clamp((e.clientX / innerWidth) * 2 - 1); ty = clamp((e.clientY / innerHeight) * 2 - 1); held = performance.now(); };
    const lean = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      rest ??= [e.gamma, e.beta];
      tx = clamp((e.gamma - rest[0]) / 22); ty = clamp((e.beta - rest[1]) / 22); held = performance.now();
    };
    const frame = (ts: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.034, (ts - last) / 1000 || 0); last = ts;
      const idle = ts - held > 2500;
      const gx = idle ? .34 * Math.sin(ts / 1900) : tx, gy = idle ? .26 * Math.sin(ts / 2500 + 1) : ty;
      vx += ((gx - x) * 70 - vx * 11) * dt; vy += ((gy - y) * 70 - vy * 11) * dt;
      x += vx * dt; y += vy * dt;
      const light = x + y * .4;
      tilt.current!.style.transform = `rotateY(${(x * 13).toFixed(3)}deg) rotateX(${(y * -9).toFixed(3)}deg)`;
      band.current!.style.transform = `translateX(${(light * 17).toFixed(3)}%)`;
      sheen.current!.style.transform = `translateX(${(light * -30).toFixed(3)}%)`;
      seal.current!.style.opacity = guilloche.current!.style.opacity = clamp(.5 + light * .75).toFixed(3);
    };
    raf = requestAnimationFrame(frame);
    addEventListener('pointermove', point, { passive: true }); addEventListener('deviceorientation', lean);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', point); removeEventListener('deviceorientation', lean); };
  }, [reduced, open]);

  let line = 0;
  const type = (text: ReactNode, className = '') => <span className={`id-type ${className}`} style={{ '--i': line++ } as CSSProperties}>{text}</span>;
  const Name = open ? 'h1' : 'p';
  return (
    <div className="id" data-mode={mode} data-phase={open ? 'open' : shutting ? 'shut' : 'rest'} data-still={reduced || undefined}>
      <div className="id-beam" aria-hidden><i /></div>
      <div className="id-stage">
        <div className="id-tilt" ref={tilt}>
          <div className="id-fold">
            <div className="id-ghost" aria-hidden />
            <div className="id-glass" aria-hidden><i ref={band} className="id-band" /><Foil kind="guilloche" shift={guilloche} /><i className="id-sweep" /></div>
            <article className="id-card" ref={card} aria-label="Your Bureau identity card">
              <header className="id-head id-plate"><span>{type('Bureau of Temporal Immigration')}</span><span>{type('2035')}</span></header>
              <div className="id-who">
                <div className="id-frame"><Portrait mode="officer" on={mode === 'officer'} /><Portrait mode="traveller" on={mode === 'traveller'} /></div>
                <Name className="id-name id-plate" ref={title} tabIndex={-1}>{type(mode === 'officer' ? 'Officer' : 'Traveller', 'id-role')} {type(me.sign, 'id-sign')}</Name>
              </div>
              <dl className="id-facts">
                <div className="id-status id-plate"><dt>{type('Status')}</dt><dd>{type(file.status)}</dd></div>
                <div className="id-plate"><dt>{type('Issued')}</dt><dd>{type(issued)}</dd></div>
                <div className="id-plate"><dt>{type('Counter')}</dt><dd>{type(file.counter)}</dd></div>
              </dl>
              <section className="id-record" data-first={file.first || undefined}>
                <h2 className="id-plate">{type(file.title)}</h2>
                <dl>{file.rows.map((r) => (
                  <div key={r.key} className="id-plate"><dt>{type(<>{r.label}{r.note && r.key !== 'best' && <small> {r.note}</small>}</>)}</dt><dd>{type(<>{r.value}{r.key === 'best' && r.note && <small>{r.note}</small>}</>)}</dd></div>
                ))}</dl>
              </section>
              <footer className="id-strip">
                <div className="id-code id-plate">
                  <svg viewBox={`0 0 ${bars.width} 1`} preserveAspectRatio="none" aria-hidden><path d={bars.d} fill="currentColor" /></svg>
                  <p><span className="visually-hidden">Card number </span>{type(number)}</p>
                </div>
                <Foil kind="seal" shift={seal} />
              </footer>
            </article>
            <div className="id-light" aria-hidden><i ref={sheen} /></div>
            <div className="id-flash" aria-hidden />
          </div>
        </div>
      </div>
      <div className="id-acts">
        <button type="button" className="id-enter" onClick={onEnter}>{mode === 'officer' ? 'Begin as officer' : 'Begin as traveller'}</button>
        <button type="button" className="id-back" onClick={onBack}>Change identity</button>
        <p className="id-note">Your card stays in this browser.</p>
      </div>
    </div>
  );
}
