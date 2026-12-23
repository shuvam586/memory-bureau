import * as seed from '../seed/index.ts';
import type { SeedData } from './localRepo.ts';

export const seedData: SeedData = {
  entries: [...seed.personas, ...seed.records, ...seed.rumours, ...seed.questions, ...seed.cases, ...seed.landingLines],
  testimonies: seed.testimonies,
  demoNodes: seed.demoNodes,
};
