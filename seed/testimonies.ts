import type { Testimony } from '../shared/types.ts';
import { tes } from './helpers.ts';
import { testimoniesModern } from './testimonies-modern.ts';

export const testimonies: Omit<Testimony, 'createdAt'>[] = [
  tes('t-01a', 'c-01', 1948, [
    ['q-money', 'Eleven annas and two pice, sir, and I know where every pice was spent. The rupee is sixteen annas. Do not let anyone tell you it is anything else.', 'r-annas'],
    ['q-food', 'What the ration card permits. My wife queues for the rice, I queue for the sugar, and we compare notes like generals.', 'r-ration-card'],
    ['q-computer', 'I have read of an electronic brain in America, as big as a godown and full of glowing valves. I hope it does not apply for my post.', 'r-eniac'],
    ['q-news', 'They still print pieces of Panditji\'s midnight speech, the one about our tryst with destiny. I have the cutting in my wallet, going soft.', 'r-tryst'],
    ['q-sport', 'Hockey! We beat Great Britain in London, four goals to nothing, under our own flag. I shook hands with a policeman.', 'r-hockey-1948'],
    ['q-work', 'We have divided the whole department between two countries. Tables, chairs, hat-pegs. I personally escorted half an encyclopaedia to the door.', 'r-office-partition'],
    ['q-books', 'I tell the office I read reports. In truth I read my son\'s Chandamama. There is a ghost in it who asks very fair questions.', 'r-chandamama'],
  ]),
  tes('t-01b', 'c-01', 1948, [
    ['q-home', 'You would notice the clock. It keeps Calcutta Time, twenty-odd minutes ahead of everyone. They say we must give it up, and I am taking it personally.', 'r-calcutta-time'],
    ['q-phone', 'I book a trunk call, I wait beside the instrument, I shout "Hello Bombay" and Bombay shouts "Who?" That is three minutes gone.', 'r-trunk-call'],
    ['q-space', 'An American rocket, a German one really, carried up a camera and took a picture of the Earth. Cloudy, as I expected.', 'r-v2-photo'],
    ['q-journey', 'There is now an aeroplane from Bombay to London with our own flag on it. My savings would carry me as far as the runway.', 'r-air-india-1948'],
    ['q-strangers', 'The night the country became free. The whole lane crowded round one wireless set. A man I had not spoken to in nine years offered me a sweet.', 'r-tryst'],
    ['q-line', '"Elementary, my dear Watson." I say it when I find a missing file. Nobody laughs, but I say it.', 'u-elementary'],
    ['q-slang', 'The soldiers left us "Kilroy was here". I found it last month on the back of a sanctioned leave application.', 'r-kilroy'],
    ['q-brand', 'Dalda, in the tin with the palm tree. My mother-in-law can detect it from the next room and announces it.', 'r-dalda'],
  ]),
  tes('t-02a', 'c-02', 1944, [
    ['q-travel', 'By tram, sir, over the new steel bridge. For years it was a bridge of boats that opened for steamers. I still pack a second lunch from habit.', 'r-howrah'],
    ['q-food', 'Rationed rice, and less than one would like. We do not waste a grain and we do not complain at table. It is a hard time to be hungry in.', 'r-ration-card'],
    ['q-money', 'Annas, pice, and a great many small debts. A tea is an anna. A second tea is a moral question.', 'r-annas'],
    ['q-film', 'Kismet, at the Roxy. Ashok Kumar plays a thief and nobody minds. I have been four times, twice on purpose.', 'r-kismet'],
    ['q-slang', '"Kilroy was here." It is on the depot wall, with a nose hanging over. I asked a sergeant who Kilroy was and he only laughed.', 'r-kilroy'],
    ['q-journey', 'I was on one of the first trams over the new bridge. Nobody cheered. An old man touched the railing as one touches a temple.', 'r-howrah'],
    ['q-school', 'My son drew Newton under a tree, with the apple landing on his head and a very surprised wig. Full marks. It is how we all learnt gravity.', 'u-newton-head'],
    ['q-phone', 'Through the exchange, by appointment, and with prayer. The military gets the line first. I get "please hold the line".', 'r-trunk-call'],
  ]),
  tes('t-02b', 'c-02', 1944, [
    ['q-home', 'Black paper on the windows, and a clock set to Calcutta Time. The rest of India may be late if it wishes.', 'r-calcutta-time'],
    ['q-brand', 'Dalda. The company says it is as good as ghee. The company has not met my mother.', 'r-dalda'],
    ['q-journey', 'The new Howrah Bridge. It opened without a band or a garland, on account of the war. I consider it the most modest giant I ever met.', 'r-howrah'],
    ['q-phone', 'I book the call in the morning and it comes in the afternoon. By then I have forgotten what I was angry about.', 'r-trunk-call'],
    ['q-line', 'The pickpocket with the good heart, from Kismet. My brother has begun combing his hair like Ashok Kumar. It does not help.', 'r-kismet'],
    ['q-news', 'The bridge was a small item, if you please. The largest thing in the city, and they printed it like a lost umbrella.', 'r-howrah'],
    ['q-books', 'Sherlock Holmes, in a borrowed copy. "Elementary, my dear Watson," he says, or so I tell everyone.', 'u-elementary'],
  ]),
  tes('t-03a', 'c-03', 1950, [
    ['q-money', 'Sixteen annas make the rupee and my salary makes about half a month. There is talk of decimals. There is always talk.', 'r-annas'],
    ['q-sport', 'The hockey final in London. Four-nil, against the very people who used to stamp our passes. I kept the newspaper flat under the mattress.', 'r-hockey-1948'],
    ['q-computer', 'They have an electronic brain in Philadelphia with thousands of valves. When a valve fails it forgets. I know officers like that.', 'r-eniac'],
    ['q-food', 'Still the ration shop, sir. The war ended and the queue did not get the letter.', 'r-ration-card'],
    ['q-books', 'Chandamama. My daughter reads the king\'s part, I am the corpse on his back.', 'r-chandamama'],
    ['q-journey', 'The Constellation from Bombay to London. My cousin saw it take off and has spoken of nothing else since.', 'r-air-india-1948'],
  ]),
  tes('t-03b', 'c-03', 1950, [
    ['q-space', 'A camera went up on a rocket and saw the edge of the world, curved, exactly as the schoolmaster said. I was a little disappointed.', 'r-v2-photo'],
    ['q-phone', 'You ask the operator for a trunk call and then you age. I have shaved while waiting for Delhi.', 'r-trunk-call'],
    ['q-brand', 'Dalda. We keep one tin for cooking and eleven empty ones for everything else we own.', 'r-dalda'],
    ['q-strangers', 'When our boys won the hockey in London. A tram conductor refused my fare. He said today the ride was on Great Britain.', 'r-hockey-1948'],
    ['q-travel', 'The rich have begun to fly to London in a silver aeroplane. The rest of us hold the tram strap and discuss it.', 'r-air-india-1948'],
    ['q-line', 'The vetala who hangs in the tree and asks riddles. Every child who has seen a Chandamama can finish the story for you.', 'r-chandamama'],
  ]),
  ...testimoniesModern,
];
