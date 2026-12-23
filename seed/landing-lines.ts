import type { LandingLineEntry } from '../shared/types.ts';

const lines = [
  'The clue was fading. I was sure of it anyway.',
  'I was fifty per cent certain, and it was the best score of my life.',
  'He remembered it perfectly. It never happened. He was still good company.',
  'Three pins. Four memories. Choose.',
  'The papers said one decade. The song in his head said another.',
  'Being unsure is a perfectly valid stamp.',
  'Nobody lied to me today. Hardly anything I heard was true.',
  'I asked what was in her pocket and she told me the year.',
  'My star sits a long way from the line. I put it there with confidence.',
  'The monocle was in my head the whole time.',
  'It was half true, which is the hardest kind to file.',
  'Everyone at the counter remembered the match. No camera did.',
  'The ghost would not answer. He said the drawer was empty.',
  'I came from a year I was not allowed to mention.',
  'Two crowds, two pasts, one very tired officer.',
];
export const landingLines: LandingLineEntry[] = lines.map((text, i) => (
  { id: `l-${String(i + 1).padStart(2, '0')}`, type: 'landingLine', text }));
