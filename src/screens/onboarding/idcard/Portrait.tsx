import { useEffect, useRef } from 'react';
import type { Mode } from '../stages.ts';

// Two original busts painted in grey on an 80 by 96 plate, then read back as amber phosphor dots.
const grad = (id: string, a: string, b: string, more = 'x1="0" y1="0" x2="1" y2=".25"') => `<linearGradient id="${id}" ${more}><stop offset=".15" stop-color="${a}"/><stop offset=".85" stop-color="${b}"/></linearGradient>`;
const DEFS = `<defs>${grad('skin', '#4e4e4e', '#ececec')}${grad('dusk', '#262626', '#a8a8a8')}${grad('cloth', '#1c1c1c', '#7d7d7d')}${grad('lit', '#4a4a4a', '#c8c8c8')}${grad('dark', '#0c0c0c', '#454545')}
  <radialGradient id="air" cx=".62" cy=".38" r=".75"><stop offset="0" stop-color="#3f3f3f"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient></defs><rect width="80" height="96" fill="url(#air)"/>`;
const ART: Record<Mode, string> = {
  officer: `
    <path d="M3 96C4 80 14 74 30 69L40 80 50 69C66 74 76 80 77 96Z" fill="url(#cloth)"/>
    <path d="M5 84Q14 75 24 73L22 80Q12 82 6 90ZM75 84Q66 75 56 73L58 80Q68 82 74 90Z" fill="#d6d6d6"/>
    <path d="M32 54H48V72L40 79 32 72Z" fill="#3a3a3a"/><path d="M43 58H48V70L43 74Z" fill="#7a7a7a"/>
    <g transform="translate(40 0) scale(1.16 1) translate(-40 0)"><path d="M28.5 34C28 49 31 58 36 62.5Q40 65 44 62.5C49 58 52 49 51.5 34Z" fill="url(#skin)"/>
    <path d="M29 34H51V41Q46 38.5 40 39 34 38.5 29 41Z" fill="#111" opacity=".75"/>
    <path d="M31.5 42Q35 40 38 42.3M42.3 42.3Q46 40 49 42" stroke="#161616" stroke-width="1.7" fill="none"/>
    <path d="M32 45Q35 43.3 38 45.3 35 47 32 45ZM42.5 45.3Q46 43.3 49 45 46 47 42.5 45.3Z" fill="#0c0c0c"/><circle cx="35.8" cy="44.9" r=".7" fill="#fff"/><circle cx="46.2" cy="44.9" r=".7" fill="#fff"/>
    <path d="M40 43L38 52.5 41 53.5Z" fill="#3c3c3c"/><path d="M36 57.3Q40 56.3 44.5 57.3" stroke="#222" stroke-width="1.5" fill="none"/><path d="M37.5 59.5H42.5" stroke="#666" stroke-width=".8"/></g>
    <path d="M27 65L40 79 53 65 57 73 44 88H36L23 73Z" fill="url(#dark)" stroke="#d0d0d0" stroke-width="1.1"/><path d="M40 80V96" stroke="#0a0a0a" stroke-width="1.4"/>
    <circle cx="45" cy="90" r="1.5" fill="#e6e6e6"/><path d="M58 84H68M58 87H68M58 90H65" stroke="#dcdcdc" stroke-width="1.5"/>
    <path d="M17 23C15 11 28 6 40 6S65 11 63 23L53 30H27Z" fill="url(#lit)"/><path d="M17 23C15 11 28 6 40 6 30 10 24 18 28 30H27Z" fill="#2b2b2b"/>
    <path d="M26 26Q40 22.5 54 26V32H26Z" fill="#141414"/><path d="M26 26.5Q40 23 54 26.5" stroke="#e8e8e8" stroke-width=".9" fill="none"/>
    <path d="M23 34Q40 26 57 34 57 39 51 38.5 40 33.5 29 38.5 23 39 23 34Z" fill="#1d1d1d"/><path d="M36 30.4Q50 30.2 55.5 35" stroke="#fff" stroke-width="1.5" fill="none"/>
    <path d="M32 17Q40 9.5 48 17 40 24.5 32 17Z" fill="#0e0e0e" stroke="#fff" stroke-width="1.3"/><circle cx="40" cy="17" r="2.3" fill="#fff"/>`,
  traveller: `
    <path d="M2 96C4 78 18 70 28 66H52C62 70 76 78 78 96Z" fill="url(#cloth)"/>
    <path d="M13 66C7 30 20 5 41 5S73 30 67 66C64 76 54 80 40 80S16 76 13 66Z" fill="url(#lit)"/>
    <path d="M13 66C7 30 20 5 41 5 27 14 21 34 25 74 18 73 14 70 13 66Z" fill="#242424"/><path d="M52 9C62 20 65 40 62 68" stroke="#7a7a7a" stroke-width="1" fill="none"/>
    <path d="M23 50C20 27 29 16 40.5 16S60 27 57 50C56 62 48 69 40 69S24 62 23 50Z" fill="#0b0b0b"/>
    <path d="M28.5 34C28 24 33 21 40 21S52 24 51.5 34 50 58 40 63C32 60 29 50 28.5 34Z" fill="url(#dusk)"/>
    <path d="M28.5 33C28 23 33 20 40 20S52 23 51.5 33Q47 26 42 25 33 26 28.5 33Z" fill="#161616"/>
    <path d="M24 37 30 38.5M50 38.5 56.5 37" stroke="#8a8a8a" stroke-width="2.4"/>
    <circle cx="33.5" cy="39.5" r="6.3" fill="url(#dark)" stroke="#f4f4f4" stroke-width="1.7"/><circle cx="46.7" cy="39.5" r="6.3" fill="url(#dark)" stroke="#fff" stroke-width="1.7"/>
    <path d="M30 41.5 35.5 35.5M43.5 41.5 49 35.5" stroke="#cfcfcf" stroke-width="1.5"/><path d="M39.2 38.5H41" stroke="#fff" stroke-width="1.7"/>
    <path d="M22.5 50Q31 46.5 40 47.5T58.5 49C63 58 62 69 57 74 47 80 32 80 23 74 18 68 19 60 22 55Z" fill="url(#lit)"/>
    <path d="M22.5 54Q40 62 60 53M21.5 60.5Q40 70 61 59M21 67Q38 76 61 65M28 76Q42 80 57 72" stroke="#222" stroke-width="1.3" fill="none"/>
    <path d="M52 73 60 71 65 96H54Z" fill="#a9a9a9"/><path d="M57 76 60 96" stroke="#333" stroke-width="1"/>
    <path d="M20 78 36 96H29L15 82Z" fill="#dadada"/><path d="M18.5 80.5 32 95.5" stroke="#444" stroke-width=".9"/>`,
};
const COLS = 60, ROWS = 72, DOT = 8;
const PHOSPHOR = ['#3a1809', '#6e2d0c', '#a84710', '#dd6c1a', '#ff9a3a', '#ffd08a'];

/** Both are drawn ahead of time, because the choice of mode and the entrance come in the same moment. */
export function Portrait({ mode, on }: { mode: Mode; on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let off = false;
    const img = new Image();
    img.onload = () => {
      const out = ref.current?.getContext('2d'), small = document.createElement('canvas');
      small.width = COLS; small.height = ROWS;
      const read = small.getContext('2d', { willReadFrequently: true });
      if (off || !out || !read) return;
      read.drawImage(img, 0, 0, COLS, ROWS);
      const px = read.getImageData(0, 0, COLS, ROWS).data;
      out.clearRect(0, 0, COLS * DOT, ROWS * DOT);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const v = px[(y * COLS + x) * 4] / 255 + ((x + y) % 2 ? .035 : -.035);
        const size = Math.min(DOT - 1, 2.5 + v * 7), at = (DOT - size) / 2;
        if (v > .3) { // the colours of a hologram come apart at the edges
          out.globalAlpha = .4; out.fillStyle = '#54d6d0'; out.fillRect(x * DOT + at - 3, y * DOT + at, size, size);
          out.fillStyle = '#ff4d6d'; out.fillRect(x * DOT + at + 3, y * DOT + at, size, size); out.globalAlpha = 1;
        }
        out.fillStyle = PHOSPHOR[Math.max(0, Math.min(5, Math.floor(v * 6)))];
        out.fillRect(x * DOT + at, y * DOT + at, size, size);
      }
    };
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${COLS}" height="${ROWS}" viewBox="0 0 80 96">${DEFS}${ART[mode]}</svg>`)}`;
    return () => { off = true; };
  }, [mode]);
  return <canvas ref={ref} aria-hidden={!on || undefined} data-off={!on || undefined} width={COLS * DOT} height={ROWS * DOT} role="img" aria-label={mode === 'officer' ? 'Officer in a peaked cap with an eye badge' : 'Traveller in a hood, round goggles and a scarf'} />;
}
