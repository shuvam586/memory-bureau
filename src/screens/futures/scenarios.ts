import type { FutureId } from './reading.ts';

export const FUTURE_IDS: FutureId[] = ['A', 'B', 'C'];
export interface Scenario { name: string; tone: string; line: string; atlas: string; feels: string[]; choices: string[] }
export const SCENARIOS: Record<FutureId, Scenario> = {
  A: {
    name: 'The Calibrated Commons', tone: 'The one to hope for',
    line: 'People still love a tall tale. They just know which shelf it lives on.',
    atlas: 'On the map, marks hug the line from corner to corner.',
    feels: [
      'Your grandmother tells the story of the great flood of 1987. Her own photograph says 1989. Nobody is embarrassed. She pencils a note in the margin and tells it again, slightly better.',
      'Every clip, quote and recipe arrives with a small tag saying where it has been. You rarely read the tag. You like knowing it is there, the way you like knowing where the fire exit is.',
      '“I am about sixty percent on that” is a perfectly good answer at dinner. It might even be attractive.',
    ],
    choices: [
      'Cameras and phones sign what they record, and apps show the signature without being asked.',
      'Schools mark “how sure are you?” next to “what is the answer?”',
      'Assistants say they are guessing when they are guessing.',
      'Newsrooms and fan wikis correct themselves in public and leave the old version visible.',
    ],
  },
  B: {
    name: 'The Soft Edit', tone: 'The one to watch for',
    line: 'Nobody lied to you. They just rounded your memories up.',
    atlas: 'On the map, thick crowds gather in the Mandela zone, all of them sure.',
    feels: [
      'You ask your phone about the school trip. It gives you sunshine. You remember rain, but the sunshine comes with a photo, and in the photo you are smiling. By Thursday you remember sunshine.',
      'Everyone is calm and everyone is certain. Arguments end quickly, because every assistant has already sanded off the corners.',
      'The only people who seem out of sorts are the ones who kept diaries.',
    ],
    choices: [
      'Assistants are graded on how pleased we feel, not on whether they were right.',
      'Photo tools improve every picture by default and keep no original.',
      'Summaries replace the documents, and the documents quietly go offline.',
      'We stop asking “how sure?” because the answer always sounds sure.',
    ],
  },
  C: {
    name: 'Two Pasts', tone: 'The one in between',
    line: 'Both halves of the table have excellent evidence. It is not the same evidence.',
    atlas: 'On the map, two tight groups judge the same kind of claim in opposite ways.',
    feels: [
      'You and your cousin watched the same final. You remember the last over. She remembers it being rained off. You each have clips, a timeline and a hundred friends who agree.',
      'Inside your half of the city everything adds up: the jokes, the anniversaries, the reasons. The trouble starts at weddings.',
      'There is a new profession. Interpreters used to work between languages. These ones work between feeds.',
    ],
    choices: [
      'Feeds learn what we already believe and stop showing us the rest.',
      'The things everyone shared, like the evening news and the town archive, lose their funding one at a time.',
      'Each side checks its facts carefully, but only against its own shelf.',
      'Nobody is paid to keep the one dull list both sides accept.',
    ],
  },
};
