/* The travellers, painted in grey on a 200 by 240 plate (two units to a dot) and read back as phosphor.
   Everyone looks a little to the left, at the officer, and is lit from that side. */
export type Frame = 'rest' | 'open' | 'blink';
type Person = { label: string; draw: (f: Frame) => string };

const grad = (id: string, a: string, b: string) => `<linearGradient id="${id}" x2="1" y2=".3"><stop offset=".1" stop-color="${a}"/><stop offset=".9" stop-color="${b}"/></linearGradient>`;
export const DEFS = `<defs>${grad('skin', '#dcdcdc', '#808080')}${grad('deep', '#bababa', '#5a5a5a')}${grad('hair', '#333', '#0e0e0e')}${grad('dark', '#4a4a4a', '#1c1c1c')}${grad('mid', '#8c8c8c', '#3c3c3c')}${grad('pale', '#fff', '#9c9c9c')}
  ${[1, 2, 4, 8].map((b) => `<filter id="b${b}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')}</defs>`;
const fill = (d: string, c: string, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const line = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const soft = (d: string, c: string, o = .6, b = 4) => fill(d, c, `opacity="${o}" filter="url(#b${b})"`);
const glow = (d: string, c: string, w: number, o = .6, b = 2) => line(d, c, w, `opacity="${o}" filter="url(#b${b})"`);

const JAW = {
  lean: 'M68 58C66 66 67 71 68 77 65 83 66 91 69 98 71 108 78 120 87 125 95 127 104 120 112 112 120 104 126 96 128 86L132 58C128 38 112 32 98 32 80 32 70 44 68 58Z',
  oval: 'M67 58C65 66 66 71 67 77 64 83 64 91 68 98 72 108 79 117 87 120 95 122 104 117 113 109 121 102 126 95 128 86L132 58C128 38 112 32 98 32 80 32 69 44 67 58Z',
  child: 'M65 62C62 70 63 76 63 82 59 90 61 100 67 106 73 113 81 117 89 117 99 118 112 113 121 106 128 99 132 92 133 84L135 58C131 38 114 30 99 30 79 30 67 44 65 62Z',
  full: 'M65 58C63 66 64 71 65 77 61 84 61 94 65 102 70 114 79 122 88 123 98 125 110 120 120 111 127 104 131 95 132 86L135 58C131 38 114 31 99 31 79 31 67 44 65 58Z',
};
type Face = { f: Frame; jaw: keyof typeof JAW; skin?: string; brow: number; lash?: boolean; smile?: number; lips?: string; neck?: number; nose?: number; extra?: string };
/** A head in three quarter view. `brow` is the weight of the brows, `smile` lifts the corners of the mouth, `extra` is clipped to the face. */
function head({ f, jaw, skin = 'skin', brow, lash, smile = 2, lips = '#4e4e4e', neck = 0, nose = 1, extra = '' }: Face) {
  const d = JAW[jaw], n = 92 - neck, y = 108 - smile, young = jaw === 'child', big = young ? 1.28 : 1.1;
  const eye = (x: number, w: number) => `<g transform="translate(${x} ${young ? 84 : 81}) scale(${big}) translate(${-x} -81)">${f === 'blink' ? line(`M${x - w} 81Q${x} 86 ${x + w} 81`, '#161616', 2.4)
    : fill(`M${x - w} 82Q${x - 1} 73 ${x + w} 81 ${x} 88.5 ${x - w} 82Z`, '#fff') + `<circle cx="${x - 1.4}" cy="80.6" r="4" fill="#0d0d0d"/><circle cx="${x - 2.6}" cy="79" r="1.3" fill="#fff"/>`
      + line(`M${x - w} 82Q${x - 1} 73 ${x + w} 81${lash ? `L${x + w + 3} 78.5` : ''}`, '#0c0c0c', lash ? 2.5 : 2.2) + line(`M${x - w + 2} 85.8Q${x} 89 ${x + w - 2} 84.6`, '#4a4a4a', 1, 'opacity=".7"')}</g>`;
  const mouth = f === 'open'
    ? fill(`M77 ${y}Q86 ${y - 3} 98 ${y - 1} 96 ${y + 11} 87 ${y + 11.5} 79 ${y + 11} 77 ${y}Z`, '#101010') + fill(`M79.5 ${y}Q87 ${y - 2} 95.5 ${y}L94 ${y + 3}H81Z`, '#f2f2f2') + line(`M81 ${y + 12}Q87 ${y + 14} 94 ${y + 11}`, lips, 2.6)
    : line(`M76 ${y}Q80 ${107 + smile * .6} 86 ${107 + smile * .6}T99 ${y - 1}`, '#1e1e1e', 2.1) + line(`M79.5 104.6Q84 102.6 86 103.8 90 102.4 95 104.6`, '#868686', 2) + line(`M81 ${111.2 + smile * .4}Q87 ${113.5 + smile * .4} 93.5 ${110.6 + smile * .4}`, lips, 2.8) + line(`M83 ${111.4 + smile * .4}Q86 ${112.6 + smile * .4} 89 ${111.8 + smile * .4}`, '#d0d0d0', 1.4);
  return `<clipPath id="face"><path d="${d}"/></clipPath>${fill(`M${n} 108L${n - 2} 150Q108 168 ${130 + neck} 148L${127 + neck} 94Z`, `url(#${skin})`)}${soft(`M${n - 4} 112Q106 132 ${127 + neck} 104V${128}Q112 144 ${n - 4} 128Z`, '#0c0c0c', .75, 2)}
    ${fill(d, `url(#${skin})`)}<g clip-path="url(#face)">
    ${soft('M112 40Q116 84 100 122L150 130V30Z', '#101010', .36, 8)}${soft('M70 74Q78 70 88 75L87 86Q76 90 69 84ZM94 75Q106 70 117 76L115 87Q104 90 95 85Z', '#1c1c1c', .22, 2)}
    ${soft('M72 50Q84 40 100 46L98 62Q84 60 72 64Z', '#fff', .45)}${soft('M67 92Q74 90 80 96L78 104Q70 102 67 92ZM99 92Q108 89 114 92 110 102 100 101Z', '#fff', .42, 2)}${soft('M80 116Q87 113 94 116L92 122H83Z', '#fff', .35, 2)}
    ${soft('M91 76Q93 90 94 99L85 102 86 88Z', '#1c1c1c', .5, 2)}${extra}</g>
    <g transform="translate(87 ${young ? 97 : 89}) scale(${nose}) translate(-87 ${young ? -97 : -89})">${glow('M84.5 78Q82 88 80.5 95', '#fff', 4, 1, 1)}${line('M88 75Q83 84 79.4 94 78 99 82.5 100.4', '#3c3c3c', 1.5, 'opacity=".7"')}${line('M82 100.2Q85 98.8 87 100.8 91 101.5 93.4 97.6', '#141414', 2.3)}</g>
    ${eye(77, 6.6)}${eye(104, 8.6)}${line('M69.5 71.5Q75 66.5 84 70.5', '#141414', brow)}${line('M94.5 70.5Q105 64.5 115.5 71.5', '#141414', brow)}${mouth}
    ${fill('M126 78Q134 72 136.5 80 137 92 131 99 126 100 125.5 94Z', `url(#${skin})`)}${line('M129 81Q134 80 133 87T129.5 94', '#2a2a2a', 1.7)}`;
}
/** Four fingers closing round an edge; the thumb and the back of the hand trail off to the right. */
const grip = (x: number, y: number, r = 0, skin = 'skin', s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${fill('M4 -15Q24 -18 27 -2T20 20L4 17Z', `url(#${skin})`)}${soft('M14 -12Q28 -8 24 18L14 16Z', '#111', .5, 2)}
  ${[0, 1, 2, 3].map((i) => `<rect x="${[-9, -11, -10, -7][i]}" y="${i * 8 - 15.5}" width="${[22, 25, 23, 19][i]}" height="7.6" rx="3.8" fill="#bdbdbd" stroke="#2e2e2e" stroke-width="1.3"/>`).join('')}</g>`;

export const PEOPLE: Record<string, Person> = {
  'p-clerk': { label: 'A thin, neat man with oiled, parted hair, round wire spectacles and a moustache, pens in his pocket and a furled umbrella in his hand', draw: (f) => `
    ${head({ f, jaw: 'lean', brow: 2.6, smile: 1, neck: -2, nose: 1.12, extra: soft('M104 94Q116 92 124 88 122 104 106 118 100 106 104 94Z', '#222', .4, 2) + glow('M76 54Q88 51 104 54M78 60Q90 57 102 60', '#444', 1.3, .7, 1) + glow('M97 99Q103 104 102 112', '#2a2a2a', 1.6, .8, 1) })}
    ${fill('M40 240C38 204 42 178 60 168L92 150 130 144 164 162C182 172 186 206 186 240Z', 'url(#dark)')}${fill('M91 147L84 162 100 222 122 190 131 143 110 156Z', 'url(#pale)')}
    ${fill('M92 145L84 158 95 169 107 157ZM131 141L107 157 121 170 136 154Z', '#fff', 'stroke="#555" stroke-width="1.4"')}${line('M105 166L103 212', '#8a8a8a', 1.4)}<circle cx="105" cy="175" r="1.6" fill="#333"/><circle cx="104" cy="191" r="1.6" fill="#333"/>
    ${fill('M84 158L64 168 74 190 70 196 100 236 101 218Z', '#3c3c3c', 'stroke="#8f8f8f" stroke-width="1.3"')}${fill('M135 150L152 160 142 186 148 192 108 236 101 218 124 190Z', '#2c2c2c', 'stroke="#777" stroke-width="1.3"')}
    ${glow('M46 200Q48 182 62 173', '#aaa', 4, .6)}${glow('M176 220Q178 190 164 172', '#777', 3, .6)}<g transform="translate(0 -10)">${line('M142 199H164', '#8f8f8f', 1.8)}${line('M147 198V186M153 198V184M159 198V187', '#fff', 2.8)}${line('M147 191V186M153 189V184M159 192V187', '#555', 2.8)}</g>
    ${fill('M69 62C60 40 74 22 102 22 130 22 142 44 134 78L130 80Q130 66 124 58 104 54 88 41 80 54 69 62Z', 'url(#hair)')}${line('M88 41Q93 31 100 25', '#a8a8a8', 1.8)}${glow('M100 33Q118 36 127 52', '#ddd', 3, .7, 1)}${glow('M71 56Q71 46 75 40', '#999', 2.4, .6, 1)}
    ${fill('M74 103Q80 97.5 86 100.5 93 97 101 103.5 94 105.5 87 103.4 80 106 74 103Z', '#121212')}
    <g fill="#fff" fill-opacity=".1" stroke="#fff" stroke-width="2"><circle cx="76.5" cy="81" r="10"/><circle cx="104.5" cy="81" r="11.5"/></g>${line('M86.5 79Q90 75.5 93 79M116 79L130 82', '#fff', 2)}
    ${fill('M34 184Q24 200 26 240H46Q48 204 40 184Z', '#1a1a1a')}${line('M34 190Q29 210 31 238M39 190Q41 212 41 238', '#6e6e6e', 1.5)}${line('M37 186V132C37 116 15 116 16 133', '#0e0e0e', 6.6)}${line('M36 184V133C36 119 17 119 17 132', '#b4b4b4', 2)}
    ${fill('M52 168L72 176 76 240H50Q62 206 46 186Z', '#353535', 'stroke="#777" stroke-width="1.2"')}${fill('M50 164L60 166 58 190 46 186Z', '#f4f4f4')}${grip(36, 168, 6)}` },
  'p-cricket': { label: 'A beaming woman with a great cloud of curly hair, hoop earrings and a cricket sweater, hugging a scorebook with a pencil in hand', draw: (f) => `
    ${fill('M62 66C40 74 30 96 42 110 30 122 40 146 60 144 66 158 92 156 98 146L122 148C132 160 158 156 160 142 178 140 184 118 172 106 184 92 176 72 164 66 166 44 146 32 134 30 122 14 100 12 90 22 70 16 54 32 58 46 52 52 54 62 62 66Z', 'url(#hair)')}
    ${head({ f, jaw: 'oval', brow: 3.4, lash: true, smile: 4, lips: '#383838' })}
    ${f === 'rest' ? fill('M78 105.5Q87 110.5 97 104.5 94 113 87 113.5 80.5 113 78 105.5Z', '#fff', 'stroke="#2a2a2a" stroke-width="1.8"') : ''}
    ${fill('M36 240C34 206 38 182 58 172L90 152 130 148 162 166C180 176 184 206 184 240Z', 'url(#pale)')}${fill('M89 150L98 190 132 146 110 158Z', 'url(#skin)')}${line('M88 151L98 194 133 147', '#1c1c1c', 5)}${line('M82 155L96 204 140 151', '#7a7a7a', 3)}
    ${[48, 58, 148, 160, 171].map((x, i) => glow(`M${x} ${[192, 180, 176, 178, 190][i]}V238`, '#555', 2.4, .6, 1)).join('')}
    ${fill('M64 62C62 44 76 28 98 28 126 26 142 44 136 84L129 74Q130 58 118 50 104 58 92 46 84 60 74 54 70 58 69 66Z', 'url(#hair)')}
    ${['M58 50Q66 30 82 30', 'M52 78Q40 88 50 102', 'M52 116Q40 128 54 138', 'M92 26Q108 18 120 28', 'M134 40Q152 40 156 56', 'M150 72Q170 76 164 94', 'M152 106Q172 110 164 128', 'M140 122Q142 142 156 142', 'M76 46Q84 36 94 40', 'M104 42Q116 36 124 46', 'M142 88Q154 92 150 104', 'M58 64Q48 66 50 74'].map((d) => glow(d, '#a5a5a5', 3, .75, 1)).join('')}
    <ellipse cx="133" cy="108" rx="6" ry="8.5" fill="none" stroke="#fff" stroke-width="2.6"/>
    <g transform="translate(0 -17) rotate(-9 90 205)">${fill('M44 176L92 182 138 174V232L92 242 44 234Z', '#202020')}${fill('M48 173L92 179V235L48 229ZM92 179L134 171V227L92 235Z', 'url(#pale)', 'stroke="#3a3a3a" stroke-width="1.4"')}
    ${[0, 1, 2, 3, 4].map((i) => line(`M52 ${184 + i * 9}L88 ${189 + i * 9}M96 ${189 + i * 9}L130 ${182 + i * 9}`, '#6c6c6c', 1.2)).join('')}${line('M64 178V228M76 180V230M108 180V230M121 177V227', '#6c6c6c', 1.2)}</g>
    ${fill('M140 240L180 236Q180 210 170 196L148 204Z', 'url(#pale)')}${line('M114 160L148 198', '#111', 6)}${line('M116 162L148 198', '#f2f2f2', 3.4)}${grip(142, 190, 14)}` },
  'p-sysadmin': { label: 'A stocky man with big square glasses and a goatee, in a checked short-sleeved shirt with a pager, a coil of network cable over his shoulder', draw: (f) => `
    ${head({ f, jaw: 'full', brow: 4.2, smile: 2, neck: 6, nose: 1.14, extra: soft('M66 104Q76 112 86 110T112 102L124 100 116 126H72Z', '#161616', .4, 2) })}
    ${f === 'open' ? '' : fill('M76 116Q87 112 98 115 97 127 87 128 78 126 76 116Z', '#1a1a1a')}${line('M76 103.5Q81 100.5 87 102.5 94 100 100 103.5', '#1a1a1a', 2.8)}
    ${fill('M26 240C22 204 28 178 52 168L86 148 136 144 172 164C190 174 194 206 194 240Z', 'url(#mid)')}
    ${[36, 52, 68, 84, 118, 134, 150, 166, 182].map((x) => line(`M${x} ${x < 50 || x > 180 ? 186 : x < 72 || x > 160 ? 168 : 156}V240`, '#1e1e1e', 2.4, 'opacity=".75"')).join('')}${[172, 188, 204, 220].map((y) => line(`M${y < 180 ? 50 : 32} ${y}H${y < 180 ? 172 : 190}`, '#e0e0e0', 1.8, 'opacity=".55"')).join('')}
    ${fill('M85 146L78 164 96 176 106 160ZM138 142L106 160 124 177 144 158Z', '#a8a8a8', 'stroke="#222" stroke-width="1.6"')}${line('M105 164L104 240', '#1a1a1a', 2)}<circle cx="109" cy="184" r="1.8" fill="#eee"/><circle cx="109" cy="206" r="1.8" fill="#eee"/>
    ${fill('M64 66C58 38 76 20 104 20 134 20 146 44 138 80L132 78Q134 62 126 52 104 54 84 44 72 50 68 66Z', 'url(#hair)')}${glow('M82 32Q104 24 126 40', '#aaa', 3.4, .6, 1)}${glow('M84 42Q104 48 122 46', '#888', 2, .6, 1)}
    <g fill="#fff" fill-opacity=".14" stroke="#0a0a0a" stroke-width="3.6" stroke-linejoin="round"><path d="M64 72H87L86 91Q84 95 78 95H70Q65 95 65 90Z"/><path d="M93 71H120L119 91Q117 96 111 96H100Q94 96 94 91Z"/></g>${line('M87 76Q90 73.5 93 76M120 76L133 80', '#0a0a0a', 3.4)}${line('M68 76L76 76M98 75.5L109 75.5', '#fff', 1.8)}
    <g fill="none">${[0, 1, 2, 3, 4].map((i) => ['#0c0c0c', ['#a4a4a4', '#fff', '#b4b4b4', '#f0f0f0', '#c4c4c4'][i]].map((c, k) => `<ellipse cx="${160 + i * 1.5}" cy="${176 - i}" rx="${32 - i * 4.6}" ry="${47 - i * 5}" transform="rotate(${10 + i * 3} 160 176)" stroke="${c}" stroke-width="${k ? 3 : 5.4}"/>`).join('')).join('')}</g>
    ${fill('M155 130L171 127 173 146 157 149Z', '#6a6a6a', 'stroke="#bbb" stroke-width="1.4"')}${line('M134 194Q122 200 126 210', '#0c0c0c', 5.4)}${line('M134 194Q122 200 126 210', '#fff', 3)}
    ${fill('M52 178H86V197H52Z', '#0c0c0c', 'stroke="#c8c8c8" stroke-width="1.8"')}${fill('M57 183H76V191H57Z', '#fff')}<circle cx="81" cy="187" r="1.5" fill="#eee"/>${line('M46 174H90', '#1a1a1a', 2.4)}` },
  'p-schoolchild': { label: 'A young schoolgirl with two looped plaits tied in big ribbons, a striped tie and pinafore, a satchel and a water bottle on a strap', draw: (f) => `<g transform="translate(8 30) scale(.92)">
    ${[0, 1].map((s) => `<g transform="${s ? 'translate(200 0) scale(-1 1)' : ''}">${line('M58 82C26 92 30 138 50 140 60 140 62 122 56 104', '#101010', 13)}${[[41, 98], [36, 108], [35, 119], [40, 131], [51, 137]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.5" transform="rotate(${y < 130 ? 30 : -30} ${x} ${y})" fill="#4a4a4a" stroke="#0a0a0a" stroke-width="1.6"/>`).join('')}</g>`).join('')}
    ${fill('M48 220C46 182 54 166 74 158L94 146 126 144 146 156C164 164 168 184 168 220Z', 'url(#pale)')}<g transform="translate(-1 6)">${head({ f, jaw: 'child', brow: 2.2, smile: 3.4, nose: .72, neck: -7, lips: '#5e5e5e' })}</g>
    ${fill('M72 222L76 168 88 162 104 184 126 160 140 166 146 222Z', 'url(#dark)')}${fill('M91 150L82 162 97 172 106 160ZM128 147L106 160 119 172 134 158Z', '#fff', 'stroke="#666" stroke-width="1.4"')}${fill('M101 161H111L109 169 115 206 106 214 99 206 103 169Z', '#e0e0e0', 'stroke="#111" stroke-width="1.4"')}${line('M102 180L112 175M101 190L113 185M101 200L114 195', '#222', 3.2)}
    ${fill('M62 76C54 42 76 22 102 22 132 22 148 46 138 84L133 82Q134 64 122 50 104 48 92 38 84 54 70 60 66 68 66 78Z', 'url(#hair)')}${line('M92 38Q96 29 103 23', '#999', 1.8)}${glow('M106 32Q124 36 131 52', '#bbb', 3.2, .7, 1)}${glow('M70 52Q72 40 84 32', '#bbb', 2.8, .7, 1)}
    ${[[40, 93, -14], [158, 93, 14]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${fill('M0 0C-8 -16 -24 -14 -23 0S-8 14 0 0C8 -16 24 -14 23 0S8 14 0 0Z', '#f6f6f6', 'stroke="#3a3a3a" stroke-width="1.5"')}${line('M-5 0L-17 -3M5 0L17 -3', '#8a8a8a', 1.5)}<circle r="4.6" fill="#cfcfcf" stroke="#333" stroke-width="1.3"/></g>`).join('')}
    ${line('M78 158Q72 184 76 214', '#151515', 7)}${line('M140 154Q148 184 142 214', '#151515', 7)}${line('M76 164Q72 184 75 210', '#888', 1.4)}${line('M132 158Q100 186 52 156', '#c8c8c8', 3)}
    <g transform="translate(6 -14) rotate(5 46 190)">${fill('M32 176H60V212Q46 218 32 212Z', '#9a9a9a', 'stroke="#1a1a1a" stroke-width="1.8"')}${fill('M36 166H56V177H36Z', '#1c1c1c')}${fill('M41 158H51V167H41Z', '#eee', 'stroke="#222" stroke-width="1.3"')}${line('M37 182V208', '#fff', 3)}${line('M33 190H59M33 202H59', '#2e2e2e', 2)}</g></g>` },
  'p-student': { label: 'A young woman with long hair and big headphones, in a hoodie, holding up a phone', draw: (f) => `
    ${fill('M62 60C50 90 58 130 44 172 60 186 84 178 90 160L128 158C138 184 160 184 170 170 152 130 156 96 142 52Z', 'url(#hair)')}${head({ f, jaw: 'oval', brow: 3.4, lash: true, smile: 2.4, lips: '#424242' })}
    ${fill('M28 240C28 202 36 184 60 174 72 152 84 148 92 146 98 158 116 160 130 144 144 146 154 156 162 170 184 182 188 206 188 240Z', 'url(#mid)')}${fill('M66 172C70 152 84 142 93 142 96 166 118 168 130 140 146 144 156 158 156 172 138 196 84 198 66 172Z', 'url(#mid)', 'stroke="#222" stroke-width="1.6"')}
    ${fill('M84 152Q96 184 108 186 124 180 138 148 126 166 110 168 96 166 84 152Z', '#161616')}${glow('M72 172Q88 188 106 190', '#ddd', 3, .7, 1)}${glow('M152 166Q146 182 128 188', '#999', 3, .6, 1)}${line('M98 186Q94 204 96 222M120 184Q124 200 121 214', '#f4f4f4', 2.6)}${line('M96 220V226M121 212V218', '#fff', 4)}
    ${soft('M138 190Q150 210 146 240H176Q176 206 160 188Z', '#151515', .5)}${glow('M178 232Q178 204 166 190', '#aaa', 3)}
    ${fill('M64 74C56 42 74 22 100 22 132 22 146 44 140 84 142 110 142 128 148 144 132 136 130 112 130 84 130 64 120 52 106 44 92 56 78 58 70 64 66 88 66 112 54 138 54 112 62 92 64 74Z', 'url(#hair)')}${glow('M108 38Q130 46 135 78T142 126', '#bbb', 3, .7, 1)}${glow('M68 58Q72 42 88 34', '#bbb', 3, .7, 1)}${glow('M58 104Q56 134 52 160', '#999', 2.4, .6, 1)}
    ${line('M64 74C56 36 78 17 101 17S148 36 139 74', '#0c0c0c', 9)}${line('M65 52C70 30 84 18 101 18S134 28 140 50', '#d6d6d6', 2.4)}${fill('M126 66Q148 60 151 82 150 106 130 104 122 84 126 66Z', '#ededed', 'stroke="#0c0c0c" stroke-width="2"')}${fill('M136 72Q146 72 145 84 143 97 134 96 130 84 136 72Z', '#2a2a2a')}${fill('M68 70Q56 68 56 84 57 100 67 100Z', '#9a9a9a', 'stroke="#0c0c0c" stroke-width="2"')}
    ${fill('M30 240Q24 210 36 196L62 206Q66 224 62 240Z', 'url(#mid)', 'stroke="#222" stroke-width="1.5"')}<g transform="rotate(-10 46 166)">${fill('M30 190L60 192 62 208 34 206Z', 'url(#skin)')}<rect x="28" y="130" width="34" height="62" rx="5" fill="#0e0e0e" stroke="#c4c4c4" stroke-width="2"/><circle cx="36" cy="139" r="3.2" fill="#888"/><circle cx="36" cy="148" r="2.4" fill="#666"/>${grip(54, 176, 0, 'skin', .95)}</g>` },
  'p-visitor': { label: 'A poised woman with a high crown of coiled hair, a clear lens over one eye, an earpiece and a tall asymmetric collar', draw: (f) => `
    ${fill('M84 26C74 6 92 -2 104 4 116 -4 138 2 134 20 144 30 134 42 120 40H96C84 42 78 34 84 26Z', 'url(#hair)')}${['M90 20Q92 8 104 12', 'M108 20Q112 8 124 12', 'M100 32Q108 22 118 30', 'M122 30Q132 30 130 20'].map((d) => glow(d, '#999', 2.6, .8, 1)).join('')}
    ${fill('M128 150C138 116 148 88 180 64 176 104 180 134 170 176Z', '#2c2c2c', 'stroke="#e8e8e8" stroke-width="2.4"')}${head({ f, jaw: 'lean', skin: 'deep', brow: 2.8, lash: true, smile: 2, lips: '#343434', neck: -1 })}
    ${fill('M34 240C34 204 42 184 62 174L90 158 130 144 168 166C184 180 188 208 188 240Z', 'url(#mid)')}${soft('M44 236Q44 196 68 180L96 166 104 240Z', '#fff', .35)}
    ${fill('M180 64C172 118 152 150 110 172L82 186 72 168 90 152Q118 148 130 126C142 98 154 80 180 64Z', 'url(#pale)', 'stroke="#2a2a2a" stroke-width="1.8"')}${glow('M172 80C164 120 144 150 98 174', '#5a5a5a', 2, .8, 1)}${line('M84 184L122 240', '#f4f4f4', 3)}${line('M94 181L134 240', '#1a1a1a', 2.6)}
    <g transform="translate(-4 -6)">${fill('M60 196L72 190 84 200 80 214 66 216 57 206Z', '#1a1a1a', 'stroke="#fff" stroke-width="1.8"')}<circle cx="70" cy="203" r="4.4" fill="#fff"/></g>
    ${fill('M68 62C66 40 82 28 102 28 126 28 138 44 134 76L130 78Q130 62 124 52 110 44 94 42 78 46 68 62Z', 'url(#hair)')}${['M76 52Q86 38 100 34', 'M90 43Q102 34 112 32', 'M106 44Q118 38 124 38', 'M120 50Q128 46 130 50'].map((d) => line(d, '#777', 1.5)).join('')}
    ${fill('M90 70L121 68Q125 80 119 93L98 94Q90 84 90 70Z', '#fff', 'fill-opacity=".22" stroke="#fff" stroke-width="2"')}${line('M121 72L134 78', '#fff', 3.4)}${fill('M127 74Q140 70 141 84 140 98 131 98 125 88 127 74Z', '#e4e4e4', 'stroke="#111" stroke-width="2"')}<circle cx="134" cy="85" r="3.4" fill="#151515"/>${line('M132 98Q124 112 108 114', '#e8e8e8', 2)}` },
};
export const STRANGER: Person = { label: 'A traveller in a deep hood, round goggles and a scarf', draw: (f) => `
    ${fill('M30 240C30 200 42 180 70 168H134C164 176 186 200 188 240Z', 'url(#mid)')}${fill('M58 150C44 80 62 16 106 14S160 84 150 150C140 180 72 184 58 150Z', 'url(#mid)')}${fill('M64 110C54 60 76 34 100 34S140 66 134 120C124 150 74 150 64 110Z', '#101010')}
    ${head({ f, jaw: 'oval', skin: 'deep', brow: 3, neck: -2 })}${fill('M64 70C60 44 78 32 100 32S138 48 134 84Q128 54 104 46 78 50 64 70Z', '#141414')}${glow('M64 120C48 70 70 24 104 20', '#ccc', 4, .7)}${soft('M140 60Q156 110 144 160L128 150Q140 110 134 60Z', '#0c0c0c', .6)}
    <g fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="3"><circle cx="76" cy="81" r="11"/><circle cx="105" cy="81" r="13"/></g>${line('M118 78L136 76M87 79H92', '#fff', 3)}
    ${fill('M58 128Q84 150 142 118 156 134 148 158 104 188 60 164 50 146 58 128Z', 'url(#pale)')}${line('M58 142Q96 166 150 134M60 156Q98 176 148 148', '#555', 2.4)}${fill('M122 160L142 152 150 222 130 228Z', '#b4b4b4', 'stroke="#444" stroke-width="1.5"')}` };
