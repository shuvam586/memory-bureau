import type { PersonaEntry } from '../shared/types.ts';

/** Wholly invented people. The visitor is speculative fiction. */
export const personas: PersonaEntry[] = [
  { id: 'p-clerk', type: 'persona', name: 'Haripada Dutta', year: 1947, role: 'Upper division clerk, Calcutta' },
  { id: 'p-cricket', type: 'persona', name: 'Philomena Vaz', year: 1983, role: 'Cricket scorer and superfan, Bombay' },
  { id: 'p-sysadmin', type: 'persona', name: 'Arvind Murthy', year: 1999, role: 'Systems administrator, Bangalore' },
  { id: 'p-schoolchild', type: 'persona', name: 'Gurleen Sandhu', year: 2008, role: 'Class 6 student, Delhi' },
  { id: 'p-student', type: 'persona', name: 'Rehana Qureshi', year: 2019, role: 'Hostel-dwelling college student, Pune' },
  { id: 'p-visitor', type: 'persona', name: 'Zoya Okafor-Iyer', year: 2031, role: 'Freelance memory auditor, Kochi', speculative: true },
];
