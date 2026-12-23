// Original illustrated traveller busts on a 200 grid, in the flat inks of a cheap 1970s print run.
import type { ReactNode } from 'react';

const INK = '#1A1822', LINE = '#2A1A12';
const skins = { a: ['#B8774A', '#8A4F2B'], b: ['#9A5C35', '#6E3B1F'], c: ['#C98A5B', '#9A5D35'], d: ['#A96A42', '#7A4526'] } as const;

function Figure(p: { skin: keyof typeof skins; back?: ReactNode; body: ReactNode; hair: ReactNode; face?: ReactNode; brow?: number; mouth?: string; scale?: number }) {
  const [sk, sh] = skins[p.skin];
  return (
    <g strokeLinejoin="round" strokeLinecap="round" transform={p.scale ? `translate(100 200) scale(${p.scale}) translate(-100 -200)` : undefined}>
      {p.back}
      <path d="M86 108H114V152L100 162 86 152Z" fill={sh} />
      {p.body}
      <ellipse cx="71.5" cy="91" rx="5.5" ry="8.5" fill={sh} /><ellipse cx="128.5" cy="91" rx="5.5" ry="8.5" fill={sh} />
      <path d="M73 82C73 58 84 49 100 49S127 58 127 82C127 105 114 124 100 124S73 105 73 82Z" fill={sk} />
      <path d="M103 49C118 51 127 60 127 82 127 105 114 124 100 124 112 114 117 100 116 84 115.5 70 112 58 103 49Z" fill={sh} opacity=".6" />
      <g fill="none" stroke={LINE} strokeWidth="2">
        <path d={`M82 ${82 - (p.brow ?? 0)}Q88.5 78 94 82M106 82Q111.5 78 118 ${82 - (p.brow ?? 0)}`} strokeWidth="2.8" />
        <path d="M99 86Q96 97 95.5 100 98 103.5 102.5 102" strokeWidth="1.8" />
        <path d={p.mouth ?? 'M92 112Q100 116.5 108 112'} strokeWidth="2.2" />
      </g>
      <g fill={INK}><ellipse cx="88.5" cy="89.5" rx="2.8" ry="3.2" /><ellipse cx="111.5" cy="89.5" rx="2.8" ry="3.2" /></g>
      <g fill="#FFF7E2"><circle cx="89.5" cy="88.3" r=".9" /><circle cx="112.5" cy="88.3" r=".9" /></g>
      {p.hair}{p.face}
    </g>
  );
}
const SHOULDERS = 'M18 200C20 168 42 153 80 144L100 162 120 144C158 153 180 168 182 200Z';

const clerk = ( // 1947: oiled parting, wire spectacles, closed collar, two good pens
  <Figure skin="a" brow={1}
    body={<>
      <path d={SHOULDERS} fill="#5B5346" /><path d="M120 144C158 153 180 168 182 200H128Z" fill="#453E33" />
      <path d="M80 144 100 170 120 144 126 152 110 200H90L74 152Z" fill="#6D6353" />
      <path d="M84 137Q100 150 116 137L120 146Q100 164 80 146Z" fill="#F0E6CC" stroke={LINE} strokeWidth="1.5" />
      <path d="M100 157V200" stroke={LINE} strokeWidth="1.6" /><g fill="#E9B650" stroke={LINE}><circle cx="100" cy="168" r="2.5" /><circle cx="100" cy="181" r="2.5" /><circle cx="100" cy="194" r="2.5" /></g>
      <path d="M130 180H156V200H130Z" fill="#5B5346" stroke={LINE} strokeWidth="1.5" /><path d="M137 169V186M145 171V186" stroke="#151C28" strokeWidth="4.5" /><path d="M137 169V176M145 171V177" stroke="#E9B650" strokeWidth="2" />
    </>}
    hair={<><path d="M71 86C66 54 82 41 103 42 124 43 133 58 129 86L124 75Q121 64 106 62 94 64 86 57 78 65 76 76Z" fill={INK} /><path d="M87 57Q99 48 121 57M84 53Q97 44 113 47" stroke="#6D6A85" strokeWidth="1.5" fill="none" /></>}
    face={<><path d="M88 108Q94 103 100 106 106 103 112 108 106 110 100 108.5 94 110 88 108Z" fill={INK} />
      <g fill="#FFF7E233" stroke="#B87918" strokeWidth="2.4"><circle cx="88.5" cy="89.5" r="9.5" /><circle cx="111.5" cy="89.5" r="9.5" /><path d="M98 88Q100 86 102 88M79 88 71 86M121 88 129 86" fill="none" /></g></>}
    mouth="M94 114Q100 116 106 114" />
);
const cricket = ( // 1983: the hair of the season, hoops, cable-knit V-neck, scoring pencil, transistor at the ear
  <Figure skin="b" brow={2}
    back={<path d="M58 132C46 122 50 110 53 102 44 88 52 74 58 68 58 48 76 32 101 31S144 48 143 68C150 74 156 88 147 102 150 110 154 122 142 132 128 138 118 130 100 130S72 138 58 132Z" fill={INK} />}
    body={<>
      <path d={SHOULDERS} fill="#F1E8CF" /><path d="M120 144C158 153 180 168 182 200H134Z" fill="#D8CAA2" />
      <path d="M78 144 100 186 122 144 131 147 100 200 69 147Z" fill="#1E4FA3" /><path d="M74 146 100 192 126 146" fill="none" stroke="#C83E2C" strokeWidth="3" />
      <path d="M82 138 100 168 118 138 128 146 114 164 100 160 86 164 72 146Z" fill="#FBF6E6" stroke={LINE} strokeWidth="1.5" />
      <path d="M40 166V200M52 162V200M148 162V200M160 166V200" stroke="#B8A777" strokeWidth="2.5" strokeDasharray="5 4" />
    </>}
    hair={<><path d="M70 92C62 60 76 40 101 40S139 60 130 92L126 80C122 66 112 64 100 65 88 64 78 66 74 80Z" fill={INK} /><path d="M73 78Q70 92 75 103L77 84ZM127 78Q130 92 125 103L123 84Z" fill={INK} /><path d="M78 54Q84 45 95 46M106 45Q119 46 124 56M88 57Q100 50 112 57" stroke="#5B587A" strokeWidth="1.8" fill="none" /></>}
    face={<><g fill="none" stroke="#E9B650" strokeWidth="2.6"><circle cx="70" cy="107" r="6" /></g><path d="M66 78 92 58" stroke="#D48817" strokeWidth="3.6" /><path d="M64 79.5 67 77" stroke={INK} strokeWidth="3" /><path d="M92 111Q96 108.5 100 110 104 108.5 108 111 100 119 92 111Z" fill="#A3342A" />
      <path d="M150 200C156 176 152 150 142 126L152 120C168 146 172 176 170 200Z" fill="#9A5C35" /><path d="M128 74H156V120H128Z" fill="#C83E2C" stroke={LINE} strokeWidth="2" /><path d="M133 79H151V97H133Z" fill="#F0C263" stroke={LINE} strokeWidth="1.2" /><path d="M136 83H148M136 88H148M136 93H148" stroke={LINE} strokeWidth="1.5" /><circle cx="142" cy="109" r="6" fill="#F1E8CF" stroke={LINE} strokeWidth="1.5" /><path d="M152 74 172 36" stroke="#8E8A80" strokeWidth="2.5" /><path d="M154 124Q144 121 145 114M156 118Q146 113 148 106" stroke="#6E3B1F" strokeWidth="5" fill="none" /></>}
    mouth="M92 111Q100 113.5 108 111" />
);
const sysadmin = ( // 1999: curtains, big frames, pager, a cable worn as jewellery
  <Figure skin="c"
    body={<>
      <path d={SHOULDERS} fill="#3E7C78" /><path d="M120 144C158 153 180 168 182 200H128Z" fill="#2C5D5A" />
      <path d="M82 138 100 164 118 138 130 147 112 172 100 164 88 172 70 147Z" fill="#E8E0C8" stroke={LINE} strokeWidth="1.5" />
      <path d="M100 164V200" stroke={LINE} strokeWidth="1.5" />
      <path d="M72 148C74 176 90 186 96 190M128 148C126 176 110 186 104 190" stroke="#4C1D95" strokeWidth="4" fill="none" /><path d="M86 186H114V200H86Z" fill="#FBF6E6" stroke={LINE} strokeWidth="1.5" /><path d="M91 191H101M91 195H98" stroke={LINE} strokeWidth="1.5" /><path d="M104 190H110V197H104Z" fill="#C83E2C" />
      <path d="M36 200C34 176 48 166 60 172S70 190 58 194 40 186 50 176" stroke="#D48817" strokeWidth="4" fill="none" />
    </>}
    hair={<><path d="M68 100C60 60 78 40 100 41S140 60 132 100L126 92C127 76 116 62 101 56 84 62 73 76 74 92Z" fill="#33211A" /><path d="M101 56Q97 48 101 43M92 60Q80 66 77 84M110 60Q121 67 123 84" stroke="#7D5943" strokeWidth="1.6" fill="none" /></>}
    face={<g stroke={INK} strokeWidth="3" fill="#CFE6E444"><path d="M77 82H97V97H79ZM103 82H123L121 97H103Z" /><path d="M97 86H103M77 84 70 86M123 84 130 86" fill="none" /><path d="M81 94 88 85M107 94 114 85" stroke="#FFFFFFAA" strokeWidth="1.6" /></g>}
    mouth="M91 113Q99 111 108 114" />
);
const schoolchild = ( // 2008: looped plaits, ribbons, tie not quite straight, bag straps
  <Figure skin="d" scale={0.9}
    back={<><path d="M66 82C48 88 44 116 56 128S74 116 68 100M134 82C152 88 156 116 144 128S126 116 132 100" fill="none" stroke={INK} strokeWidth="11" /><path d="M52 98 62 104M48 112 60 114M148 98 138 104M152 112 140 114" stroke="#5B587A" strokeWidth="1.8" /></>}
    body={<>
      <path d={SHOULDERS} fill="#FBF8EE" /><path d="M120 144C158 153 180 168 182 200H132Z" fill="#DDD6C2" />
      <path d="M46 156C50 172 50 186 48 200H64C66 184 64 166 60 150ZM154 156C150 172 150 186 152 200H136C134 184 136 166 140 150Z" fill="#7A2A9A" /><path d="M50 180H64M136 180H150" stroke="#E9B650" strokeWidth="4" />
      <path d="M94 152H106L110 163 107 200H89L95 163Z" fill="#A32D1D" stroke={LINE} strokeWidth="1.2" /><path d="M94 172 109 180M92 186 107 194" stroke="#F0C263" strokeWidth="4" />
      <path d="M82 138 97 156 86 168 70 147ZM118 138 103 156 114 168 130 147Z" fill="#FFFDF5" stroke={LINE} strokeWidth="1.5" />
    </>}
    hair={<><path d="M69 90C62 56 80 42 100 42S138 56 131 90L126 76Q116 64 101 55 85 64 74 76Z" fill={INK} /><path d="M101 55V43" stroke="#8D89A8" strokeWidth="1.6" />
      <g fill="#C83E2C" stroke={LINE} strokeWidth="1.2"><path d="M66 80 48 70 47 86ZM66 80 52 98 66 98ZM134 80 152 70 153 86ZM134 80 148 98 134 98Z" /><circle cx="66" cy="81" r="4" /><circle cx="134" cy="81" r="4" /></g></>}
    face={<g fill="#C83E2C" opacity=".28"><ellipse cx="82" cy="103" rx="5" ry="3.5" /><ellipse cx="118" cy="103" rx="5" ry="3.5" /></g>}
    mouth="M90 110Q100 120 110 110Z" />
);
const student = ( // 2019: top knot, hoodie, headphones on duty round the neck
  <Figure skin="b"
    back={<circle cx="101" cy="33" r="14" fill={INK} />}
    body={<>
      <path d={SHOULDERS} fill="#454A63" /><path d="M120 144C158 153 180 168 182 200H128Z" fill="#33374B" />
      <path d="M66 148C64 132 76 128 84 134L100 160 116 134C124 128 136 132 134 148 128 170 112 180 100 180S72 170 66 148Z" fill="#5A6080" stroke={LINE} strokeWidth="1.5" /><path d="M84 138 100 164 116 138V146L100 172 84 146Z" fill="#F0E6CC" />
      <path d="M90 174V196M110 174V192" stroke="#F0E6CC" strokeWidth="3" /><path d="M58 152C62 176 82 188 100 188S138 176 142 152" fill="none" stroke={INK} strokeWidth="6" />
      <rect x="48" y="132" width="19" height="32" rx="8" fill="#D48817" stroke={LINE} strokeWidth="1.6" transform="rotate(12 57 148)" /><rect x="133" y="132" width="19" height="32" rx="8" fill="#D48817" stroke={LINE} strokeWidth="1.6" transform="rotate(-12 143 148)" />
    </>}
    hair={<><path d="M71 84C68 54 82 44 101 44S133 54 129 84L126 74C122 60 112 58 101 58S79 60 74 74Z" fill={INK} /><path d="M82 60Q90 50 99 46M118 60Q111 50 103 46M94 33Q101 28 109 33" stroke="#6D6A85" strokeWidth="1.6" fill="none" /></>}
    face={<><path d="M74 70C70 84 71 98 74 110M126 70C130 84 129 98 126 110" stroke={INK} strokeWidth="2.6" fill="none" /><circle cx="103.8" cy="101" r="1.3" fill="#F0C263" /><g stroke="#C83E2C" strokeWidth="2.2" fill="#FFF7E222"><path d="M78 84Q88 80 97 85 97 97 88 98 79 97 78 84ZM103 85Q112 80 122 84 121 97 112 98 103 97 103 85Z" /><path d="M97 87Q100 85 103 87" fill="none" /></g><path d="M93 111Q97 108.5 100 110 103 108.5 107 111 100 117.5 93 111Z" fill="#A3342A" /></>}
    mouth="M93 111Q100 113 107 111" />
);
const visitor = ( // 2031: silver crop, one-lens visor, a collar that is also a small observatory
  <Figure skin="c"
    back={<><circle cx="100" cy="92" r="66" fill="none" stroke="#D48817" strokeWidth="3" /><circle cx="100" cy="92" r="72" fill="none" stroke="#D48817" strokeWidth="1" strokeDasharray="2 5" /><path d="M157 48 161 58 171 62 161 66 157 76 153 66 143 62 153 58Z" fill="#C83E2C" /><circle cx="37" cy="110" r="7" fill="#7C5CC4" stroke={LINE} strokeWidth="1.5" /></>}
    body={<>
      <path d={SHOULDERS} fill="#4C1D95" /><path d="M120 144C158 153 180 168 182 200H128Z" fill="#341069" />
      <path d="M68 150C64 128 74 124 82 130Q100 152 118 130C126 124 136 128 132 150Q100 184 68 150Z" fill="#EDE4F9" stroke={LINE} strokeWidth="1.6" /><path d="M74 148Q100 174 126 148" fill="none" stroke="#7C5CC4" strokeWidth="2" strokeDasharray="1.5 4" />
      <circle cx="100" cy="178" r="11" fill="#F0C263" stroke={LINE} strokeWidth="1.6" /><path d="M100 169 102.5 175.5 109 178 102.5 180.5 100 187 97.5 180.5 91 178 97.5 175.5Z" fill="#4C1D95" />
      <path d="M30 176Q52 164 74 200M170 176Q148 164 126 200" fill="none" stroke="#F0C263" strokeWidth="2" />
    </>}
    hair={<><path d="M71 82C68 50 86 40 106 42 128 44 133 62 129 84L125 72C116 72 108 62 92 60 82 62 76 70 74 82Z" fill="#CFC9D8" /><path d="M78 62Q88 46 110 47M96 58Q112 54 126 68" stroke="#8C84A0" strokeWidth="1.8" fill="none" /></>}
    face={<><path d="M68 82Q100 74 132 82L130 97Q116 102 104 97L100 93 96 97Q84 102 70 97Z" fill="#2B1458" stroke="#F0C263" strokeWidth="2" /><path d="M76 85Q90 81 98 82L88 95Q80 96 75 94Z" fill="#B79BF0" opacity=".7" /><circle cx="116" cy="89" r="3" fill="#F0654B" /></>}
    mouth="M93 112Q101 115 108 110" />
);
const unknown = ( // nobody in particular, wearing a hat about it
  <g strokeLinejoin="round">
    <path d={SHOULDERS} fill="#465064" /><path d="M120 144C158 153 180 168 182 200H128Z" fill="#2E3646" /><path d="M72 146 100 200 82 200 60 152ZM128 146 100 200 118 200 140 152Z" fill="#5C677D" />
    <path d="M86 112H114V152L100 164 86 152Z" fill="#3A3145" /><path d="M73 84C73 60 84 50 100 50S127 60 127 84C127 105 114 124 100 124S73 105 73 84Z" fill="#54475F" />
    <path d="M100 74 104.5 89.5 120 94 104.5 98.5 100 114 95.5 98.5 80 94 95.5 89.5Z" fill="#F0C263" />
    <path d="M70 66C70 34 82 30 92 34Q100 38 108 34C118 30 130 34 130 66Z" fill="#151C28" /><path d="M70 56H130V67H70Z" fill="#C83E2C" /><path d="M50 72Q60 62 100 63T150 72Q130 80 100 79T50 72Z" fill="#151C28" />
  </g>
);
export const BUSTS: Record<string, ReactNode> = {
  'p-clerk': clerk, 'p-cricket': cricket, 'p-sysadmin': sysadmin, 'p-schoolchild': schoolchild, 'p-student': student, 'p-visitor': visitor,
};
export const bustFor = (personaId: string) => BUSTS[personaId] ?? unknown;
