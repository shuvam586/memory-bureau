import { expect, it } from 'vitest';
import * as seed from '../seed/index.ts';
import { Catalog } from '../server/repo.ts';
import { LocalSearch } from '../server/search.ts';
import { seedData } from '../server/seedData.ts';

const search = new LocalSearch(new Catalog(seedData.entries));
it.each(['what does a loaf of bread cost', 'how much is the price of a ticket'])('sends "%s" to the money question', (q) => {
  const id = search.questions(q)[0]?.entry.id;
  expect(seed.questions.find((x) => x.id === id)?.topics).toContain('money');
});
it.each(['asdf qwer zxcv', 'blorp'])('still shrugs at "%s"', (q) => expect(search.questions(q)).toEqual([]));
