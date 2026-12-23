import type { CaseEntry } from '../shared/types.ts';

const c = (
  id: string, personaId: string, originYear: number, centralClaimId: string,
  claimText: string, note: string, [papersStart, papersEnd]: [number, number],
): CaseEntry => ({ id, type: 'case', personaId, originYear, centralClaimId, claimText, note, papersStart, papersEnd });

export const cases: CaseEntry[] = [
  c('c-01', 'p-clerk', 1948, 'u-elementary',
    "I clearly remember reading it in the book itself: Holmes turns and says, \"Elementary, my dear Watson.\"",
    "Arrived with a tiffin carrier and four copies of his own application. Corrected the grammar on ours.", [1945, 1963]),
  c('c-02', 'p-clerk', 1944, 'r-howrah',
    "I clearly remember our great new bridge opening with no ceremony at all, just one tram crossing in the dark.",
    "Keeps his umbrella furled indoors and his opinions open. Asked twice whether the lights should be covered.", [1950, 1966]),
  c('c-03', 'p-clerk', 1950, 'r-hockey-1948',
    "I clearly remember our hockey team beating Great Britain four-nil in London, in front of their own crowd.",
    "Older, thinner on top, humming something haunted. Refuses to be photographed without his fountain pen.", [1949, 1971]),

  c('c-04', 'p-cricket', 1984, 'u-kapil-175',
    "I clearly remember watching Kapil's hundred and seventy-five against Zimbabwe on television. Every ball of it.",
    "Has kept a scorebook of this interview. We are currently forty for two.", [1968, 1988]),
  c('c-05', 'p-cricket', 1981, 'r-disco-deewane',
    "I clearly remember a schoolgirl from Karachi singing disco, and all of Bombay dancing to it at weddings.",
    "Taps the table in fours. Offered the guard a boiled sweet and his full name in the averages.", [1984, 2000]),
  c('c-06', 'p-cricket', 1988, 'u-hockey-national',
    "I clearly remember being taught that hockey is the official national game of India. It was in the book.",
    "Asked to be finished before Sunday morning, and would not say why. Everyone else in the queue nodded.", [1965, 1989]),

  c('c-07', 'p-sysadmin', 1997, 'u-hopper-bug',
    "I clearly remember why we call it a bug: Grace Hopper found a moth in a computer, and that is where the word began.",
    "Something in his pocket beeps every few minutes. He says it is hungry.", [1978, 1994]),
  c('c-08', 'p-sysadmin', 1999, 'r-eclipse-99',
    "I clearly remember the Sun going out over India just before evening, in the middle of the monsoon.",
    "Unshaven, over-caffeinated. Asked our clerk how many digits her forms keep for the date.", [1998, 2012]),
  c('c-09', 'p-sysadmin', 2001, 'u-y2k-hoax',
    "I clearly remember that Y2K was a hoax. Midnight came, and there was never anything wrong with the machines.",
    "Asks before opening any envelope that says it loves him. Answers every question with another question: \"Final?\"", [1978, 2003]),

  c('c-10', 'p-schoolchild', 2007, 'r-pluto',
    "I clearly remember our teacher making us cross a whole planet out of the science book with a ruler.",
    "Water bottle, ink on two fingers, one sock up. Bowled an imaginary last over all the way down the corridor.", [2002, 2022]),
  c('c-11', 'p-schoolchild', 2009, 'u-great-wall',
    "I clearly remember it from our school book: from the Moon you can see one thing we built, and it is the Great Wall.",
    "Worried about her strawberries, which will apparently wither by four o'clock. Carries no strawberries.", [2012, 2028]),

  c('c-12', 'p-student', 2018, 'u-nano-chip',
    "I clearly remember that the pink two-thousand note has a chip in it, so that a satellite can find it.",
    "Asked for the wifi password before a chair. Yawned, and blamed a hundred strangers and one parachute.", [2016, 2033]),
  c('c-13', 'p-student', 2020, 'r-final-2019',
    "I clearly remember a World Cup final that was tied, then tied again, and then decided by counting boundaries.",
    "Stood two metres from the desk, unasked, and wiped down the pen. Her forearms ache. She says it was the coffee.", [1996, 2014]),

  c('c-14', 'p-visitor', 2029, 'u-houston',
    "I clearly remember the recording from Apollo 13. The man says, \"Houston, we have a problem.\"",
    "Hummed four notes at the tea stall and looked hurt when asked for coins.", [2014, 2032]),
  c('c-15', 'p-visitor', 2032, 'r-chandrayaan-3',
    "I clearly remember being young and watching India land near the south pole of the Moon. The room wept at a graph.",
    "Went silent at nine o'clock exactly and waited for the rest of us to do the same. Posted a letter upwards.", [2014, 2035]),
];
