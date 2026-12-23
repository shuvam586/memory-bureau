import type { RecordEntry } from '../shared/types.ts';
import { recordsEarly } from './records-1940s-70s.ts';
import { recordsMiddle } from './records-1959-1995.ts';
import { recordsNet } from './records-1995-2011.ts';
import { recordsLate } from './records-2013-2026.ts';
import { recordsCoverage } from './records-coverage.ts';
import { recordsSpeculative } from './records-speculative.ts';

export const records: RecordEntry[] = [
  ...recordsEarly, ...recordsMiddle, ...recordsNet, ...recordsLate, ...recordsCoverage, ...recordsSpeculative,
];
