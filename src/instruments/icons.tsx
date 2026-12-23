import type { Category } from '../../shared/types.ts';

// Engraved category marks on a 64 grid. Stroke is inherited, so the plate they sit on sets the ink.
const PATHS: Record<Category, string> = {
  // a kettle that has been on since morning
  everyday: 'M17 30H43L47 48Q47 53 41 53H19Q13 53 13 48ZM20 30Q21 23 30 23T40 30M30 23V19M27.5 18.5H32.5M46 37 55 28 58 31 48 45M14 34Q5 33 6 41T14 47M17 41H44M37 15Q34 12 37 9T37 4M44 17Q41 14 44 11T44 6M19 45H25M29 45H35',
  // a television with opinions
  technology: 'M9 21H55Q57 21 57 23V49Q57 51 55 51H9Q7 51 7 49V23Q7 21 9 21ZM12 27Q26 24 41 27Q43 36 41 45Q26 48 12 45Q10 36 12 27ZM50 29.5a2.8 2.8 0 1 0 .01 0M50 38a2.8 2.8 0 1 0 .01 0M46 46H54M46 49H54M14 51 11 57M50 51 53 57M32 21 20 6M32 21 45 5M17 32Q22 30 27 31M17 36H22',
  // a page torn off the wall calendar
  events: 'M12 14H52V50L44 57H12ZM52 50H44V57M12 24H52M20 9V18M32 9V18M44 9V18M32 28 34.6 36.2 43 38 34.6 40 32 49 29.4 40 21 38 29.4 36.2ZM17 28V31M17 52H22M47 28V31',
  // a gramophone, horn open
  culture: 'M13 43H51V54H13ZM9 54H55V58H9ZM32 43V36M20 39.5H44V43M32 36Q35 30 31 25M31 25Q17 25 9 17 7 11 12 6 26 7 35 20ZM12 6Q20 14 31 25M9 17Q20 20 31 25M20 7Q27 15 33 23M44 39.5 50 28 53 30M18 48.5H25M39 48.5H46M32 46.5V51',
};
export const CategoryIcon = ({ category, size = 64 }: { category: Category; size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={PATHS[category]} /></svg>
);
