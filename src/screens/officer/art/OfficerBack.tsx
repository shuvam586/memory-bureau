import { useId } from 'react';
import './art.css';

/* The officer from behind, looking up and to the right, made of the same enamel, cream and brass as the compass. */
const COAT = 'M14 400C12 326 24 274 76 250 116 234 168 230 194 212L304 212C330 228 364 234 394 250 434 272 446 330 446 400Z';
const SKULL = 'M178 118C174 160 184 192 196 200L190 240H300L302 208C314 200 321 188 323 176 331 170 334 158 329 148 332 140 335 132 333 122L330 104Z';
const CROWN = 'M-100 -50C-106 -24 -88 2 -75 10Q0 34 75 6C92 -6 106 -28 100 -52 84 -88 -84 -88 -100 -50Z';
const BAND = 'M-76 6Q0 32 76 2L72 34Q0 62 -72 38Z';
const COLLAR = 'M174 238C175 224 180 214 190 207Q246 236 308 206C316 214 320 224 321 236Q250 274 174 238Z';

export function OfficerBack() {
  const id = `oa${useId().replace(/[^\w-]/g, '')}`, u = (k: string) => `url(#${id}${k})`;
  const stops = (...s: [number, string, number?][]) => s.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />);
  /** A groove cut in enamel: a dark line with a lit lower lip. */
  const cut = (d: string, w = 2.4) => <g fill="none" strokeLinecap="round"><path d={d} stroke="#f08a5c" strokeWidth={w} opacity=".75" transform="translate(1.4 1.8)" /><path d={d} stroke="#5e1d0d" strokeWidth={w} /></g>;
  /** Brass wire, lit from above like the compass ring. */
  const wire = (d: string, w = 5) => <g fill="none" strokeLinecap="round"><path d={d} stroke="#6b4118" strokeWidth={w} /><path d={d} stroke="#c9974c" strokeWidth={w * .68} transform="translate(0 -.5)" /><path d={d} stroke="#fde6ac" strokeWidth={w * .24} transform="translate(-.3 -1.1)" /></g>;
  const button = (x: number, y: number, r: number) => <g><circle cx={x} cy={y + 1.5} r={r + 1} fill="#2b0d04" opacity=".5" /><circle cx={x} cy={y} r={r} fill={u('brass')} stroke="#6b4118" /><circle cx={x - r * .25} cy={y - r * .3} r={r * .35} fill="#fff3cf" /></g>;
  return (
    <svg className="oa-officer" viewBox="0 0 480 400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}coat`} cx=".36" cy=".1" r=".95">{stops([0, '#e0602c'], [.35, '#c9471a'], [.72, '#a83814'], [1, '#6a210d'])}</radialGradient>
        <radialGradient id={`${id}crown`} cx=".36" cy=".16" r=".9">{stops([0, '#ea7443'], [.4, '#c9471a'], [.8, '#98310f'], [1, '#5e1d0d'])}</radialGradient>
        <linearGradient id={`${id}top`} x2=".9" y2="1">{stops([0, '#ee8354'], [.45, '#d1501f'], [1, '#b03c14'])}</linearGradient>
        <linearGradient id={`${id}ink`} x2="1" y2=".2">{stops([0, '#17131b'], [.28, '#4a4450'], [.5, '#2a252f'], [1, '#0d0a10'])}</linearGradient>
        <linearGradient id={`${id}cream`} x2=".3" y2="1">{stops([0, '#fffaf1'], [.6, '#f3e7d6'], [1, '#d6c2a6'])}</linearGradient>
        <linearGradient id={`${id}brass`} x2=".4" y2="1">{stops([0, '#fbe9b4'], [.45, '#c9974c'], [1, '#774815'])}</linearGradient>
        <linearGradient id={`${id}skin`} x2="1" y2=".25">{stops([0, '#5b2c18'], [.55, '#9c5a34'], [1, '#d08c5c'])}</linearGradient>
        <filter id={`${id}s`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${id}l`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12" /></filter>
        <clipPath id={`${id}cc`}><path d={COAT} /></clipPath><clipPath id={`${id}ck`}><path d={SKULL} /></clipPath><clipPath id={`${id}cw`}><path d={CROWN} /></clipPath>
      </defs>

      <path d={COAT} fill={u('coat')} />
      <g clipPath={u('cc')}>
        <path d="M14 410C14 330 26 276 78 254L104 248C56 276 40 340 40 410Z" fill="#f59a6c" opacity=".7" filter={u('l')} />
        <path d="M392 250C446 290 450 350 450 410H384C406 350 402 300 392 250Z" fill="#3a0f05" opacity=".7" filter={u('l')} />
        <path d="M160 236Q246 290 332 232L350 262Q246 320 140 262Z" fill="#3a0f05" opacity=".6" filter={u('s')} />
        <path d="M120 300Q170 280 222 296L214 330Q160 318 120 340Z" fill="#f59a6c" opacity=".35" filter={u('l')} />
        <path d="M100 400C98 350 92 320 82 300M374 400C380 350 386 320 394 296" stroke="#3a0f05" strokeWidth="14" fill="none" opacity=".5" filter={u('s')} />
        {cut('M104 402C102 352 96 322 84 296')}{cut('M372 402C378 352 384 322 394 292')}{cut('M102 300Q140 314 190 320')}{cut('M330 319Q354 314 376 306')}{cut('M260 384V402')}
        <path d="M13 400C13 327 25 275 77 251 116 235 168 231 192 213" fill="none" stroke="#ffc19c" strokeWidth="3" opacity=".85" transform="translate(2.5 2.5)" />
      </g>
      <path d="M78 254Q120 240 172 226L178 242Q126 258 92 276Q78 270 78 254Z" fill={u('cream')} />{wire('M78 254Q120 240 172 226L178 242Q126 258 92 276Q78 270 78 254Z', 4)}{button(96, 262, 5)}
      <path d="M396 250Q362 236 322 227L322 243Q354 253 382 270Q395 264 396 250Z" fill={u('cream')} />{wire('M396 250Q362 236 322 227L322 243Q354 253 382 270Q395 264 396 250Z', 4)}{button(380, 257, 5)}

      <path d={SKULL} fill={u('skin')} />
      <g clipPath={u('ck')}>
        <path d="M170 100H292C288 130 276 144 273 172 272 194 258 208 238 213 216 218 198 220 186 212L170 200Z" fill="#17131b" />
        <path d="M196 219Q240 220 262 202 276 190 275 164" stroke="#3a2119" strokeWidth="11" fill="none" opacity=".8" filter={u('s')} /><path d="M196 130Q204 170 226 190M218 134Q226 168 240 188M240 136Q246 160 254 178" stroke="#5a4c50" strokeWidth="4" fill="none" opacity=".6" filter={u('s')} />
        <path d="M170 100H340V146Q250 168 170 146Z" fill="#0d0508" opacity=".55" filter={u('s')} />
        <path d="M304 164Q318 158 330 146L330 172 314 184Z" fill="#ffcda2" opacity=".75" filter={u('s')} /><path d="M290 196Q306 194 318 180L326 190 300 212Z" fill="#3f1c0e" opacity=".5" filter={u('s')} />
        <path d="M176 206Q250 226 320 196V240H176Z" fill="#1c0703" opacity=".6" filter={u('s')} />
      </g>
      <path d="M276 150C284 136 300 140 299 156 298 170 288 184 280 182 272 178 274 164 276 150Z" fill={u('skin')} stroke="#3f1c0e" strokeWidth="1.6" /><path d="M281 154C286 146 294 149 292 158 290 168 285 172 282 174" fill="none" stroke="#4a2010" strokeWidth="2.6" strokeLinecap="round" />

      <path d={COLLAR} fill={u('ink')} /><path d="M180 232Q248 258 314 228" fill="none" stroke="#6a6472" strokeWidth="5" opacity=".6" filter={u('s')} />{wire('M190 207Q246 236 308 206', 5)}{wire('M174 238Q250 274 321 236', 4)}

      <g transform="translate(248 104) rotate(-13)">
        <path d="M66 0C94 -8 122 -16 140 -15 151 -13 151 -3 142 4 122 18 98 29 70 34Z" fill={u('ink')} /><path d="M73 32C100 27 124 15 142 3 148 -2 149 -7 145 -11" fill="none" stroke="#8d8794" strokeWidth="2.4" />
        <path d={BAND} fill={u('ink')} /><path d="M-60 24Q-20 42 30 36" fill="none" stroke="#8d8794" strokeWidth="6" opacity=".55" filter={u('s')} />{wire('M-73 33Q0 57 73 29', 5)}
        <path d={CROWN} fill={u('crown')} />
        <g clipPath={u('cw')}><path d="M-104 -40Q-90 2 -30 16L10 0Q-60 -6 -90 -34Z" fill="#ffb58c" opacity=".75" filter={u('s')} /><path d="M60 20Q104 0 116 -50L80 -30Z" fill="#3a0f05" opacity=".6" filter={u('s')} /></g>
        {wire('M-75 9Q0 34 75 5', 4)}
        <path d="M-100 -48C-96 -96 92 -100 100 -50 84 -10 -84 -6 -100 -48Z" fill={u('top')} /><path d="M-100 -47C-84 -5 84 -9 100 -49" fill="none" stroke="#5e1d0d" strokeWidth="2.6" /><path d="M-99 -50C-82 -9 82 -13 99 -52" fill="none" stroke="#ffc19c" strokeWidth="2.2" opacity=".9" /><path d="M-70 -30Q10 -6 86 -42 60 -60 0 -44Z" fill="#8a2c10" opacity=".4" filter={u('s')} />
        <path d="M-80 -62Q-40 -84 24 -80 -20 -70 -50 -54Z" fill="#ffd9c2" opacity=".65" filter={u('s')} />
      </g>

      {[['#5e1d0d', 334.4], ['#f08a5c', 337.6], [u('cream'), 336]].map(([c, y]) => <g key={y} transform={`translate(260 ${y})`} fill="none" stroke={c as string} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-50 0Q0 -44 50 0 0 40 -50 0Z" /><circle r="20" /><path d="M-48 -20Q0 -52 48 -20" />
        <path d="M4 -9A10 10 0 1 0 10 -1 5 5 0 0 1 4 -9ZM-2.5 -33 0 -56 2.5 -33ZM-20 -30 -28 -52 -15 -32ZM20 -30 28 -52 15 -32ZM-35 -22 -50 -38 -31 -25ZM35 -22 50 -38 31 -25Z" fill={c as string} stroke="none" />
      </g>)}
    </svg>
  );
}
