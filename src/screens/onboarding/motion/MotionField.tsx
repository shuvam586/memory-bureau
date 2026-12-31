import { useEffect, useRef, useState } from 'react';
import { COLOURS, COUNT, INKS, PERIOD, module, sample, spring } from './poster.ts';
import { FRAG, VERT } from './shader.ts';
import './motion.css';

const STILL = 0; // the poster shown when nothing may move
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const ramp = (t: number, from: number, to: number) => { const x = Math.min(1, Math.max(0, (t - from) / (to - from))); return x * x * (3 - 2 * x); };

function build(gl: WebGLRenderingContext) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(prog, name);
  gl.uniform3fv(at('uInk'), COLOURS.slice(0, INKS).flatMap(rgb));
  return { res: at('uRes'), cell: at('uCell'), glass: at('uGlass'), gather: at('uGather'), ground: at('uGround'), fade: at('uFade'), disc: at('uCase'), seg: at('uSeg'), rad: at('uRad') };
}

export const LOADER_MS = PERIOD + 100; // one whole loop, then off from the first poster while it is held
export function MotionField({ leaving, reduced, onStart }: { leaving: boolean; reduced: boolean; onStart: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const live = useRef(leaving);
  live.current = leaving;
  const begun = useRef(onStart);
  begun.current = onStart;
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const box = root.current!, canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    let u = gl && build(gl);
    if (!gl || !u) { setFlat(true); begun.current(); return; }
    canvas.className = 'mf-canvas';
    box.append(canvas);

    const now = new Float32Array(COUNT * 5), seg = new Float32Array(COUNT * 4), rad = new Float32Array(COUNT);
    let raf = 0, start = 0, left = 0, last = 0, slow = 0, quality = 1, ready = false;
    const size = () => {
      const most = Math.max(1, Math.sqrt(3.6e6 / (box.clientWidth * box.clientHeight || 1))); // big Retina windows do not need every pixel
      const dpr = Math.min(devicePixelRatio || 1, 2, most) * quality;
      const w = Math.round(box.clientWidth * dpr), h = Math.round(box.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };
    const draw = (t: number, out: number) => {
      size();
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H || !u) return;
      const { cell, wide, four } = module(W, H);
      sample(t, now);
      let cx = 0, cy = 0, R = 0;
      if (out > 0) { // the case may still be gliding into place, so ask every frame
        const at = box.getBoundingClientRect(), c = document.querySelector('.ob-compass')?.getBoundingClientRect();
        cx = ((c ? c.left + c.width / 2 : at.left + W / 2) - at.left) / cell - .5;
        cy = ((c ? c.top + c.height / 2 : at.top + H / 2) - at.top) / cell - .5;
        R = (c ? c.width / 2 : W * .39) / cell;
      }
      for (let i = 0; i < COUNT; i++) {
        let [ax, ay, bx, by, r] = now.subarray(i * 5, i * 5 + 5);
        if (four && ax > 3.5) { ax++; bx++; }
        if (wide) [ax, ay, bx, by] = [ay, ax, by, bx];
        if (!reduced) r = r * spring((t - 40 - 38 * ((ax + ay) % 10)) / 700) - (t < 1200 ? .3 * (1 - ramp(t, 0, 300 + 38 * ((ax + ay) % 10))) : 0);
        if (out > 0) {
          const da = Math.hypot(ax - cx, ay - cy), db = Math.hypot(bx - cx, by - cy), wait = 14 * Math.min(da, db);
          const near = ramp(out, wait, wait + 600), far = ramp(out, wait + 110, wait + 760);
          const ka = da < db ? near : far, kb = da < db ? far : near;
          ax += (cx - ax) * ka; ay += (cy - ay) * ka; bx += (cx - bx) * kb; by += (cy - by) * kb;
          r += (Math.min(r, R * .5) - r) * far;
        }
        seg.set([ax, ay, bx, by], i * 4); rad[i] = r;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.cell, cell * canvas.width / W);
      gl.uniform1f(u.glass, (reduced ? 1 : ramp(t, 150, 700)) * (1 - ramp(out, 0, 380)));
      gl.uniform1f(u.gather, ramp(out, 0, 780));
      gl.uniform1f(u.ground, ramp(out, 220, 820)); // black turns white as the compass comes up
      gl.uniform2f(u.fade, 1 - ramp(out, 640, 1080), 1 - ramp(out, 860, 1220));
      gl.uniform3f(u.disc, cx, cy, out > 0 ? R * spring((out - 90) / 1000) - .6 * (1 - ramp(out, 0, 160)) : -9);
      gl.uniform4fv(u.seg, seg); gl.uniform1fv(u.rad, rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const frame = (ts: number) => {
      raf = requestAnimationFrame(frame);
      if (!ready) { // the first draw can block for a second on a cold GPU: wait it out before the clock starts
        draw(0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); ready = true;
        return;
      }
      if (!start) { start = performance.now(); begun.current(); } // ts may date from before the stall
      if (live.current && !left) { left = ts; box.dataset.clear = ''; }
      // A device that cannot keep up gets fewer pixels, not fewer frames.
      if (ts - last > 24 && ts - last < 120) { if (++slow > 24 && quality > .5 && !left) { quality -= .2; slow = 0; } } else if (slow) slow -= .5;
      last = ts;
      draw(Math.max(0, ts - start), left ? Math.max(1, ts - left) : 0);
    };
    const still = () => { if (u) draw(STILL, 0); };
    const watch = new ResizeObserver(still);
    const play = () => { if (reduced) { still(); watch.observe(box); begun.current(); } else raf = requestAnimationFrame(frame); };
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); u = null; setFlat(true); };
    const back = () => { u = build(gl); if (u) { setFlat(false); play(); } };
    canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back);
    play();
    return () => {
      cancelAnimationFrame(raf); watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove(); delete box.dataset.clear;
    };
  }, [reduced]);

  return <div ref={root} className="mf" aria-hidden data-flat={flat || undefined} data-leaving={leaving || undefined} data-still={reduced || undefined}>{flat && <Flat />}</div>;
}

/** The first poster as plain SVG, for browsers without WebGL. */
function Flat() {
  const p = sample(STILL, new Float32Array(COUNT * 5));
  const { cell, wide } = module(innerWidth, innerHeight);
  return (
    <svg className="mf-flat" width={innerWidth} height={innerHeight} viewBox={`-.5 -.5 ${innerWidth / cell} ${innerHeight / cell}`}>
      {COLOURS.slice(0, INKS).map((ink, i) => {
        const [ax, ay, bx, by, r] = p.subarray(i * 5, i * 5 + 5);
        return <path key={i} d={wide ? `M${ay} ${ax}L${by} ${bx + .001}` : `M${ax} ${ay}L${bx + .001} ${by}`} stroke={ink} strokeWidth={r * 2} strokeLinecap="round" />;
      })}
    </svg>
  );
}
