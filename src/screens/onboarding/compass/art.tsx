import { useId } from 'react';

/* Everything is drawn in the units of the baked faces: a 704 square with the case centred on 352, 352. */
const SHAPE = 'M-8.6 -38.2 L-6.4 -137.5 L-6.6 -156 Q-7 -161.5 -11 -162 L-16.5 -162.6 Q-19.4 -163.3 -18.4 -166.4 L0 -230 L18.4 -166.4 Q19.4 -163.3 16.5 -162.6 L11 -162 Q7 -161.5 6.6 -156 L6.4 -137.5 L8.6 -38.2 A39.2 39.2 0 0 1 8 38.3 L7 176 Q7.4 184 13 186 Q38 197 38.4 226 Q38.2 231.5 35 227.5 Q24 205.5 0 205.2 Q-24 205.5 -35 227.5 Q-38.2 231.5 -38.4 226 Q-38 197 -13 186 Q-7.4 184 -7 176 L-8 38.3 A39.2 39.2 0 0 1 -8.6 -38.2Z';

export function Needle({ shadow }: { shadow?: boolean }) {
  const id = useId();
  if (shadow) return <svg className="cp-needle cp-needle-shadow" viewBox="-240 -240 480 480"><path d={SHAPE} fill="#0d0705" stroke="#0d0705" strokeWidth="3" /></svg>;
  return (
    <svg className="cp-needle" viewBox="-240 -240 480 480">
      <defs>
        <linearGradient id={`${id}k`} x1="-20" x2="20" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#2d2932" /><stop offset=".5" stopColor="#242028" /><stop offset="1" stopColor="#1a171e" /></linearGradient>
        <clipPath id={`${id}c`}><path d={SHAPE} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <path d={SHAPE} fill={`url(#${id}k)`} />
        <path d="M-30 -240H0V-137H-30Z" fill="#d23a3a" /><path d="M0 -240H30V-137H0Z" fill="#c22f34" />
        <path d={SHAPE} fill="none" stroke="#0d0b10" strokeWidth="3.4" strokeOpacity=".55" />
        <path d="M-6.4 -137.5 L-6.6 -156 Q-7 -161.5 -11 -162 L-16.5 -162.6 Q-19.4 -163.3 -18.4 -166.4 L0 -230 L18.4 -166.4 Q19.4 -163.3 16.5 -162.6 L11 -162 Q7 -161.5 6.6 -156 L6.4 -137.5" fill="none" stroke="#8f1c22" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function Hub() {
  const id = useId();
  return (
    <svg className="cp-art" viewBox="0 0 704 704">
      <defs>
        <linearGradient id={`${id}a`} x2="1" y2="0"><stop offset="0" stopColor="#d5a052" /><stop offset=".12" stopColor="#f0cf86" /><stop offset=".35" stopColor="#95611f" /><stop offset=".62" stopColor="#774815" /><stop offset=".88" stopColor="#d8a558" /><stop offset="1" stopColor="#8a571d" /></linearGradient>
        <linearGradient id={`${id}l`} x2="0" y2="1"><stop offset="0" stopColor="#f6dc9a" stopOpacity="0" /><stop offset=".45" stopColor="#f6dc9a" /><stop offset="1" stopColor="#e9c67d" /></linearGradient>
        <linearGradient id={`${id}b`} x2="0" y2="1"><stop offset="0" stopColor="#d9ab5e" /><stop offset=".5" stopColor="#8f5e27" /><stop offset=".82" stopColor="#b07d39" /><stop offset="1" stopColor="#6b4114" /></linearGradient>
        <linearGradient id={`${id}c`} x2=".3" y2="1"><stop offset="0" stopColor="#fbe9b4" /><stop offset=".5" stopColor="#e9c67d" /><stop offset="1" stopColor="#f3d690" /></linearGradient>
        <radialGradient id={`${id}g`} cx=".45" cy=".42" r=".6"><stop offset="0" stopColor="#07493c" /><stop offset=".7" stopColor="#04382d" /><stop offset="1" stopColor="#021d18" /></radialGradient>
        <radialGradient id={`${id}s`}><stop offset=".72" stopOpacity=".6" /><stop offset="1" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}k`}><ellipse cx="351.9" cy="321.2" rx="19.9" ry="18.5" /></clipPath>
      </defs>
      <ellipse cx="353" cy="331" rx="34" ry="34" fill={`url(#${id}s)`} />
      <ellipse cx="352" cy="327.8" rx="28.7" ry="29.4" fill={`url(#${id}b)`} />
      <path d="M325.2 322 A26.8 29 0 0 0 378.8 322" fill="none" stroke={`url(#${id}l)`} strokeWidth="1.8" />
      <path d="M327.8 322 A24.2 26.4 0 0 0 376.2 322" fill="none" stroke={`url(#${id}a)`} strokeWidth="4.4" />
      <path d="M329.2 322 A22.8 24 0 0 0 374.8 322" fill="none" stroke="#7a4714" strokeWidth="1.6" opacity=".7" />
      <ellipse cx="352" cy="320.4" rx="22" ry="21" fill="#4a2c0c" stroke={`url(#${id}c)`} strokeWidth="2.4" />
      <g clipPath={`url(#${id}k)`}>
        <rect x="330" y="300" width="44" height="42" fill={`url(#${id}g)`} />
        <path d="M352 303 L366 307 L358 316 L352 312Z" fill="#022b23" /><path d="M366 307 L373 319 L362 321 L358 316Z" fill="#075244" />
        <path d="M353 322 L362 316 L364 326 L356 330Z" fill="#065c4b" /><path d="M356 330 L364 326 L361 339 L351 340Z" fill="#056150" />
        <path d="M373 319 L371 331 L364 326 L362 321Z" fill="#044638" /><path d="M351 329 L356 330 L351 340 L341 335Z" fill="#043e33" />
        <path d="M331 319 L340 322 L343 330 L334 331Z" fill="#054c3e" /><path d="M334 308 L345 303 L350 310 L341 314Z" fill="#0a5546" />
        <path d="M341.5 313.5 L348.5 309.5 L353.5 317.5 L349.5 326 L343 325.5 L339.8 319Z" fill="#6a918d" opacity=".72" />
        <path d="M360 325 L366 324 L364.5 333Z" fill="#5c948a" opacity=".6" />
        <ellipse cx="351.9" cy="321.2" rx="19.2" ry="17.8" fill="none" stroke="#02201a" strokeWidth="2.4" opacity=".7" />
      </g>
    </svg>
  );
}

/** The ring seen `open` (1 facing us, 0 edge on), turned by `deg` inside the crown's own frame. */
export const ringPath = (open: number, deg: number) => {
  const ry = 68 * open, a = deg * Math.PI / 180, dx = 64.5 * Math.cos(a), dy = 64.5 * Math.sin(a);
  return `M${734.2 - dx} ${572.1 - dy} A64.5 ${ry} ${deg} 1 1 ${734.2 + dx} ${572.1 + dy} A64.5 ${ry} ${deg} 1 1 ${734.2 - dx} ${572.1 - dy}Z`;
};
const RING = ringPath(1, 0);
/** Gold wire: lit from above, so the lighter strokes ride up on the darker ones. */
const Wire = () => (
  <g fill="none">
    <path className="cp-wire" d={RING} stroke="#6b4118" strokeWidth="15" /><path className="cp-wire" d={RING} stroke="#99662a" strokeWidth="12.4" transform="translate(-.4 -.7)" />
    <path className="cp-wire" d={RING} stroke="#c8954a" strokeWidth="9" transform="translate(-.6 -1.3)" /><path className="cp-wire" d={RING} stroke="#e3b566" strokeWidth="6.2" transform="translate(-.8 -1.8)" />
    <path className="cp-wire" d={RING} stroke="#f3d085" strokeWidth="3.8" transform="translate(-.9 -2.1)" /><path className="cp-wire" d={RING} stroke="#fde6ac" strokeWidth="1.5" transform="translate(-1 -2.3)" />
  </g>
);

export function Crown() {
  const id = useId();
  return (
    <div className="cp-crown">
      <svg className="cp-art" viewBox="0 0 704 704">
        <defs>
          <radialGradient id={`${id}b`} cx=".44" cy=".36" r=".68"><stop offset="0" stopColor="#cf4c1c" /><stop offset=".45" stopColor="#b84119" /><stop offset=".8" stopColor="#983418" /><stop offset="1" stopColor="#742615" /></radialGradient>
          <radialGradient id={`${id}h`}><stop offset="0" stopColor="#f2b094" /><stop offset=".4" stopColor="#e58560" stopOpacity=".7" /><stop offset="1" stopColor="#d9592a" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}c`}><stop offset="0" stopColor="#52515d" /><stop offset=".5" stopColor="#33323c" stopOpacity=".8" /><stop offset="1" stopColor="#14131a" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${id}n`} x1="660" y1="522" x2="721" y2="554" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3d1008" stopOpacity=".95" /><stop offset=".22" stopColor="#5a1b0d" stopOpacity="0" /><stop offset=".72" stopColor="#5a1b0d" stopOpacity="0" /><stop offset=".9" stopColor="#3d1008" stopOpacity=".9" /></linearGradient>
          <linearGradient id={`${id}u`} x2="0" y2="1"><stop offset=".55" stopColor="#6e2413" stopOpacity="0" /><stop offset="1" stopColor="#5e1f12" stopOpacity=".85" /></linearGradient>
          <clipPath id={`${id}e`}><circle cx="690" cy="537.8" r="37.4" /></clipPath>
          <linearGradient id={`${id}f`} x2="1"><stop offset="0" stopColor="#c3b5a6" /><stop offset=".5" stopColor="#a39586" /><stop offset="1" stopColor="#b8aa9b" /></linearGradient>
          <linearGradient id={`${id}t`} x2="1"><stop offset="0" stopColor="#c4b6a7" /><stop offset=".55" stopColor="#e9ddcf" /><stop offset="1" stopColor="#dccfc0" /></linearGradient>
        </defs>
        <circle cx="690" cy="537.8" r="37.4" fill={`url(#${id}b)`} />
        <ellipse cx="686" cy="528" rx="17" ry="14" fill={`url(#${id}h)`} />
        <g clipPath={`url(#${id}e)`}>
          <rect x="650" y="498" width="80" height="80" fill={`url(#${id}n)`} /><rect x="650" y="498" width="80" height="80" fill={`url(#${id}u)`} />
        </g>
        <path d="M711 509 A36 36 0 0 1 725.6 533" fill="none" stroke="#d8683c" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
        <g transform="translate(659.2 520.4) rotate(-61) scale(.965 1.08)">
          
          <path d="M-38.4 1 Q-38.4 -8 -30 -10 Q0 -12.6 30 -10 Q38.4 -8 38.4 0 Q38 8.6 29 9.4 Q0 8.4 -29 9.6 Q-38 9 -38.4 1Z" fill="#0b0a0f" />
          <ellipse cx="7" cy="-3.6" rx="29" ry="6.4" fill={`url(#${id}c)`} />
        </g>
        <g transform="translate(713.9 552.5) rotate(-61.7)">
          
          <path d="M-27.6 3 Q-27.6 -1.4 -23 -1.6 L23 -1.6 Q28 -1.4 27.6 4 C25 13.4 11 17 0 17 C-11 17 -25 13.4 -27.6 3Z" fill={`url(#${id}t)`} />
          <path d="M-26.4 6.6 Q0 4.2 26.4 5.8 C23.6 13.8 10 16.8 0 16.8 C-10 16.8 -23.8 13.8 -26.4 6.6Z" fill={`url(#${id}f)`} />
        </g>
        <path className="cp-hole" d="M663.4 560.4 Q674 561.5 680.4 573" fill="none" stroke="#3a1008" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg className="cp-art cp-ring" viewBox="0 0 704 704">
        <defs><clipPath id={`${id}o`}><path clipRule="evenodd" d="M640 480H820V660H640Z M663.6 561 Q674 562.5 679.6 573.4 A37.4 37.4 0 1 0 661.5 561.4Z" /></clipPath></defs>
        <g clipPath={`url(#${id}o)`}><Wire /></g>
      </svg>
    </div>
  );
}
