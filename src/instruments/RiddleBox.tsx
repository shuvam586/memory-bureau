import { useId, type ReactNode } from 'react';
import { Metal, Screw, star } from './common.tsx';
import './RiddleBox.css';

const LEAF = 'M0 0C9 2 11 11 0 20 -11 11 -9 2 0 0Z';

/** Betal's riddle-box with the pointed star. children = riddle/controls. awake = eyes open. */
export function RiddleBox(p: { awake: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div className="bt-betal" data-awake={p.awake || undefined}>
      <svg className="bt-betal-box" viewBox="0 0 160 190" aria-hidden>
        <Metal id={id} />
        <defs>
          <radialGradient id={`${id}n`} cx=".5" cy=".62" r=".75"><stop offset="0" stopColor="#4B3A8C" /><stop offset=".6" stopColor="#241B4B" /><stop offset="1" stopColor="#120F26" /></radialGradient>
          <radialGradient id={`${id}e`}><stop offset="0" stopColor="#FFF3B8" /><stop offset=".6" stopColor="#F6C445" /><stop offset="1" stopColor="#D9791B" /></radialGradient>
        </defs>
        <path d="M6 24Q6 14 16 14H56L80 2 104 14H144Q154 14 154 24V174Q154 184 144 184H16Q6 184 6 174Z" fill={`url(#${id}b)`} stroke="#4A2C06" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M17 60A63 38 0 0 1 143 60V173H17Z" fill={`url(#${id}d)`} stroke="#4A2C06" /><path d="M21 61A59 35 0 0 1 139 61V169H21Z" fill={`url(#${id}n)`} stroke="#1B1026" />
        <path d={star(80, 16, 12, 4, 8)} fill="#C83E2C" stroke="#4A2C06" strokeWidth=".8" /><circle cx="80" cy="16" r="3" fill="#FCE9B4" />
        <Screw x={15} y={25} turn={15} /><Screw x={145} y={25} turn={70} /><Screw x={12.5} y={176} r={3} turn={50} /><Screw x={147.5} y={176} r={3} turn={5} />
        <circle cx="114" cy="66" r="13" fill="#F6E9C0" /><circle cx="109" cy="63" r="11.5" fill="#352A68" />
        <g fill="#FBE3A2">{[[36, 78], [44, 128], [122, 104], [30, 104], [126, 142], [54, 60]].map(([x, y], i) => <path key={i} d={star(x, y, i % 2 ? 2.4 : 3.6, 0.9, 4)} />)}</g>
        <g className="bt-betal-swing">
          {/* the figure, hung by the feet as is traditional */}
          <path d="M71 47C69 62 73 72 77 84M89 47C91 62 87 72 83 84" stroke="#7F74CC" strokeWidth="6.5" fill="none" strokeLinecap="round" />
          <path d="M66 45Q71 40 76 45M84 45Q89 40 94 45" stroke="#7F74CC" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M71 82Q80 78 89 82L92 108Q80 116 68 108Z" fill="#7F74CC" /><path d="M80 90Q74 92 71 90M80 96Q74 98 70 96M80 90Q86 92 89 90M80 96Q86 98 90 96" stroke="#4B4192" strokeWidth="1.4" fill="none" />
          <path d="M68 70 92 70 95 88 88 84 85 95 79 85 73 94 71 84 65 88Z" fill="#C83E2C" stroke="#7B1D10" strokeWidth=".8" strokeLinejoin="round" /><path d="M68 74H92" stroke="#F0C263" strokeWidth="2" />
          <path d="M70 106C57 112 53 126 56 146M90 106C103 112 107 126 104 146" stroke="#7F74CC" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M56 145 52 156M56 145 56.5 158M56 145 61 155M104 145 108 156M104 145 103.5 158M104 145 99 155" stroke="#7F74CC" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M65 134C62 150 67 154 65 166 71 160 72 156 73 153 74 160 77 164 79 169 82 163 83 158 85 153 88 158 90 162 95 165 93 154 98 150 95 134Z" fill="#E9E4F4" /><path d="M72 146Q72 154 69 160M80 146V162M88 146Q89 154 92 160" stroke="#A9A0CE" strokeWidth="1.2" fill="none" />
          <path d="M64 122 50 114 63 133ZM96 122 110 114 97 133Z" fill="#7F74CC" stroke="#4B4192" strokeWidth=".8" />
          <path d="M80 104C93 104 98 114 97 127 96 139 89 143 80 143S64 139 63 127C62 114 67 104 80 104Z" fill="#8E83DA" /><path d="M80 104C93 104 98 114 97 127 96 139 89 143 80 143 90 134 92 114 80 104Z" fill="#5F54AE" opacity=".6" />
          {/* grin, inverted with the rest of him */}
          <path d="M70 118Q80 105 90 118 80 112 70 118Z" fill="#1B1026" /><path d="M74 114.5 75.5 118.5 77.5 113ZM86 114.5 84.5 118.5 82.5 113Z" fill="#FFFDF0" />
          <path d="M79 121Q80 125 81 121" stroke="#3A3180" strokeWidth="1.3" fill="none" />
          <g className="bt-betal-open"><circle cx="72" cy="129" r="11" fill="#F6C445" opacity=".22" /><circle cx="88" cy="129" r="11" fill="#F6C445" opacity=".22" /><circle cx="72" cy="129" r="6.2" fill={`url(#${id}e)`} /><circle cx="88" cy="129" r="6.2" fill={`url(#${id}e)`} /><path d="M72 124Q74 129 72 134 70 129 72 124ZM88 124Q90 129 88 134 86 129 88 124Z" fill="#1B1026" /></g>
          <g className="bt-betal-shut" stroke="#1B1026" strokeWidth="1.8" fill="none" strokeLinecap="round"><path d="M66 130Q72 125 78 130M82 130Q88 125 94 130" /></g>
        </g>
        {/* his peepal branch */}
        <path d="M21 52C44 42 60 50 80 45S120 44 139 38" stroke="#3B2414" strokeWidth="7" fill="none" /><path d="M21 50C44 40 60 48 80 43S120 42 139 36" stroke="#7A5230" strokeWidth="2" fill="none" />
        <g fill="#6E8B4E" stroke="#2F4021" strokeWidth=".7"><path d={LEAF} transform="translate(38 49) rotate(14) scale(.85)" /><path d={LEAF} transform="translate(50 47) rotate(-16) scale(.65)" /><path d={LEAF} transform="translate(124 43) rotate(-12) scale(.8)" /></g>
      </svg>
      <div className="bt-betal-slip">{p.children}</div>
    </div>
  );
}
