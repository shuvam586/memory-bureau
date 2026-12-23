import type { Category, QuestionEntry, Topic } from '../shared/types.ts';

const q = (id: string, category: Category, topics: Topic[], text: string): QuestionEntry =>
  ({ id, type: 'question', category, topics, text });

export const questions: QuestionEntry[] = [
  // Everyday life
  q('q-money', 'everyday', ['money'], 'Turn out your pockets. What do you pay with, and how?'),
  q('q-food', 'everyday', ['food'], 'What is everyone eating or drinking where you come from?'),
  q('q-wear', 'everyday', ['clothing'], 'What are people wearing, on their bodies or their wrists?'),
  q('q-home', 'everyday', ['home'], 'Describe your home life. What would I notice first?'),
  q('q-travel', 'everyday', ['travel'], 'How do people get about, and what are they riding in?'),
  q('q-brand', 'everyday', ['brands'], 'Name a brand that everybody knows, and tell me why.'),
  q('q-school', 'everyday', ['school'], 'What do children and students get up to at school?'),
  // Technology
  q('q-phone', 'technology', ['phone'], 'If you need to telephone somebody, what happens?'),
  q('q-computer', 'technology', ['computing'], 'What can you tell me about computers?'),
  q('q-internet', 'technology', ['internet'], 'What do people do on the internet, if you know the word?'),
  q('q-games', 'technology', ['gaming'], 'What games are people playing when they should be working?'),
  q('q-space', 'technology', ['space'], 'What has been sent up into space, as far as you know?'),
  q('q-gadget', 'technology', ['phone', 'computing'], 'Which machine or device are people making a fuss about?'),
  // Events
  q('q-news', 'events', ['news'], 'What is the big story in the newspapers?'),
  q('q-sport', 'events', ['sport'], 'Which sporting moment are people still going on about?'),
  q('q-sky', 'events', ['space'], 'Has anything overhead made people stop and look up?'),
  q('q-strangers', 'events', ['news', 'sport'], 'What was the last event that got strangers talking to each other?'),
  q('q-journey', 'events', ['travel'], 'Is there a journey or a vehicle that people are proud of?'),
  q('q-work', 'events', ['work'], 'What is the talk at your place of work?'),
  // Culture
  q('q-film', 'culture', ['film'], 'Which film should I have seen?'),
  q('q-song', 'culture', ['music'], 'What song can nobody get out of their head?'),
  q('q-tv', 'culture', ['tv'], 'What is on television, if you have such a thing?'),
  q('q-radio', 'culture', ['radio'], 'What do you listen to on the wireless?'),
  q('q-books', 'culture', ['books'], 'What are people reading?'),
  q('q-slang', 'culture', ['slang'], 'Teach me an expression that people use all the time.'),
  q('q-line', 'culture', ['film', 'books'], 'Give me a story, or a line from one, that everybody knows.'),
];
