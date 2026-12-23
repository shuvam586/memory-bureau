import type { Testimony } from '../shared/types.ts';
import { tes } from './helpers.ts';

/** Cases 4 to 15: the scorer, the sysadmin, the schoolchild, the student and the visitor. */
export const testimoniesModern: Omit<Testimony, 'createdAt'>[] = [
  // c-04, the cricket scorer, 1984
  tes('t-04a', 'c-04', 1984, [
    ['q-sport', 'Lord\'s, men, Lord\'s! Forty-three runs, and Kapil holding up the Cup. I have the whole match in my scorebook, and the ink ran where I cried on Mohinder.', 'r-world-cup-83'],
    ['q-tv', 'Hum Log. A family with every problem God invented, and then Ashok Kumar comes on and tells us what to think of it. My mother answers him back.', 'r-hum-log'],
    ['q-space', 'Our own Rakesh Sharma went up with the Russians! Mrs Gandhi asked him how India looks from there. "Better than all the world," he said. I was a puddle.', 'r-rakesh-sharma'],
    ['q-computer', 'I saw on a magazine cover that the computer was man of the year. A machine! What did it average, I would like to know.', 'r-machine-year'],
    ['q-food', 'Two-minute noodles, the new thing. My nephews timed it with my stopwatch. Seven minutes and eleven seconds.', 'r-maggi-launch'],
    ['q-work', 'Our side of the city is all mills, and the mills are quiet. The strike never ended, it only stopped being in the paper. Men sell socks outside the gates.', 'r-mill-strike'],
    ['q-film', 'Coolie. In the fight they freeze the picture and write on the screen that this is the punch that nearly killed Amitabh. Nobody in the hall breathed.', 'r-coolie'],
  ]),
  tes('t-04b', 'c-04', 1984, [
    ['q-home', 'We have a colour set since the Asian Games. The whole building comes. I put newspaper on the floor and I collect no fee, but I accept snacks.', 'r-asiad-colour'],
    ['q-travel', 'BEST bus, front seat, upper deck. But one fellow in our lane has got the little Maruti. He washes it more than he drives it.', 'r-maruti'],
    ['q-phone', 'You apply, you wait, you grow old. Till then I use the Irani\'s telephone and he listens to every word and gives advice.', 'r-phone-queue'],
    ['q-games', 'That coloured cube. I solved it once, by accident, and nobody was in the room.', 'r-cube'],
    ['q-song', 'Disco Deewane is still at every wedding. Father Pinto asked them to stop and then asked what the words were.', 'r-disco-deewane'],
    ['q-sky', 'When Rakesh Sharma was up, my neighbours went to the terrace and waved. In the daytime. I also waved.', 'r-rakesh-sharma'],
    ['q-strangers', 'The night Kapil took the Cup. A bus stopped in the middle of the road and the driver got down and danced with a policeman.', 'r-world-cup-83'],
    ['q-line', '"Play it again, Sam." I do the voice and the cigarette. The cigarette is a pencil.', 'u-sam'],
  ]),

  // c-05, the cricket scorer, 1981
  tes('t-05a', 'c-05', 1981, [
    ['q-song', 'Disco Deewane! She is only a schoolgirl, and she has my aunt dancing. My aunt has a hip.', 'r-disco-deewane'],
    ['q-space', 'A rocket of our own, from our own beach, with a satellite called Rohini on top. It worked. I scored it as a boundary.', 'r-slv3'],
    ['q-games', 'The cube from Hungary, with the six colours. The boys in the pavilion do it during maiden overs.', 'r-cube'],
    ['q-wear', 'HMT watch, left wrist, face inwards so I can see it while I am writing. My father waited months for that watch.', 'r-hmt'],
    ['q-sport', 'Hockey is the national game, men, everyone knows, it is in the book. I say it with great respect and then I go and score the cricket.', 'u-hockey-national'],
    ['q-food', 'Thums Up, from the Irani, in the bottle. The American one packed up and left. This one burns nicely in the nose.', 'r-thums-up'],
    ['q-books', 'My niece has a new comic, Tinkle, all in English, with a simpleton called Suppandi. I borrow it "to check the spelling".', 'r-tinkle'],
  ]),
  tes('t-05b', 'c-05', 1981, [
    ['q-money', 'A two-rupee note, with our satellite on the back of it. The conductor gives me change in toffees.', 'r-two-rupee-note'],
    ['q-phone', 'The form is submitted. I was told five years, and the man said it kindly.', 'r-phone-queue'],
    ['q-news', 'They put a satellite up with our own rocket. The bus was reading one newspaper, all forty of us, over one man\'s shoulder.', 'r-slv3'],
    ['q-film', 'Casablanca at the club, on a sheet. "Play it again, Sam," says the lady. The projector broke and we never saw who got on the aeroplane.', 'u-sam'],
    ['q-home', 'You would smell washing powder. Nirma. And you would hear me singing the tune, which I do not even like.', 'r-nirma'],
    ['q-journey', 'My brother has booked a Chetak scooter. We have the receipt framed. God willing he will ride it before he retires.', 'r-chetak'],
    ['q-games', 'There is a machine at the seafront where a yellow mouth eats dots. The ghosts get me every time, always the pink one.', 'r-pac-man'],
  ]),

  // c-06, the cricket scorer, 1988
  tes('t-06a', 'c-06', 1988, [
    ['q-tv', 'Ramayan, Sunday morning. My building bathes first. One lady puts a garland on the set. Try and get a taxi, just try.', 'r-ramayan'],
    ['q-song', 'Mile Sur Mera Tumhara. It comes on between programmes and I stop whatever I am doing and wait for my line.', 'r-mile-sur'],
    ['q-phone', 'There is a yellow booth now, at the corner. The meter runs in red numbers and so does my heart.', 'r-pco'],
    ['q-food', 'Noodles in a packet. The children have it after school and leave me the soup. Two minutes, they say, and they believe it.', 'r-maggi-launch'],
    ['q-sport', 'Kapil\'s hundred and seventy-five. I tell everyone I saw it on television. Come to think of it, I also remember the smell of the ground.', 'u-kapil-175'],
    ['q-travel', 'The Maruti has taken over. You do not hear it coming. The Ambassador, at least, gave you time to pray.', 'r-maruti'],
    ['q-brand', 'Rasna. That small girl says "I love you, Rasna" and my niece says it also, to a jug.', 'r-rasna'],
  ]),
  tes('t-06b', 'c-06', 1988, [
    ['q-strangers', 'Kapil and Zimbabwe, still. A man on the Churchgate local said he saw it on television. I said so did I. We shook hands like veterans.', 'u-kapil-175'],
    ['q-tv', 'When Ramayan is on you could play a Test match on the main road. No traffic, no dogs even.', 'r-ramayan'],
    ['q-books', 'Tinkle. The barber keeps a pile. I have let him cut it far too short because I had not reached the end of Suppandi.', 'r-tinkle'],
    ['q-money', 'Two-rupee notes, soft like old cloth. There is a satellite on the back, if you iron it.', 'r-two-rupee-note'],
    ['q-gadget', 'The yellow telephone booth! After ten at night it is cheaper, so the whole lane stands there in nightclothes, very dignified.', 'r-pco'],
    ['q-journey', 'My cousin took delivery of a Maruti. White. We all went to see it, with a coconut.', 'r-maruti'],
    ['q-song', 'The one on Doordarshan in all the languages. We are a building of nine languages and for once everybody gets a turn.', 'r-mile-sur'],
    ['q-home', 'Nirma on the line, fourteen shirts, all white. We are cricket people.', 'r-nirma'],
  ]),

  // c-07, the sysadmin, 1997
  tes('t-07a', 'c-07', 1997, [
    ['q-sky', 'Yes. The comet. We had a power cut and I went up to the roof to swear at the sky, and there it was with its tail out. I came down quite calm.', 'r-hale-bopp'],
    ['q-tv', 'The cable man brought us Zee. My father says it is the end of civilisation. He says it during the advertisements, so as not to miss anything.', 'r-zee'],
    ['q-games', 'My desk has an egg on it, and in the egg is a pet, and the pet is dying because of this interview.', 'r-tamagotchi'],
    ['q-internet', 'Dial, scream, wait. One picture takes the time of one coffee. If my mother lifts the phone, the internet is over.', 'r-vsnl'],
    ['q-computer', 'I know why it is called a bug, at least. Grace Hopper, one moth, one logbook. We have the photo above the server.', 'u-hopper-bug'],
    ['q-food', 'There is a coffee shop on Brigade Road where you sit for two hours with one cup and nobody hits you with a towel. The future is here.', 'r-coffee-day'],
    ['q-books', 'The God of Small Things. My sister is reading it to me over the phone, so it is costing us more than the prize.', 'r-god-small-things'],
  ]),
  tes('t-07b', 'c-07', 1997, [
    ['q-phone', 'I have a mobile. It is the size of a shoe and I pay when people ring me, so I have asked people not to.', 'r-mobile-incoming'],
    ['q-money', 'Gandhiji is on the new notes. I like them. The old ones at least came out of the wash alive, though.', 'r-gandhi-notes'],
    ['q-internet', 'ICQ. I am a seven-digit number. I have a friend in Finland who is also a number. We discuss weather.', 'r-icq'],
    ['q-film', 'Dilwale Dulhania Le Jayenge. I have not cried, I have had dust in the eye at the same railway station six times.', 'r-ddlj'],
    ['q-school', 'My niece does her projects from a CD. Encarta. She pressed print and handed in nineteen pages about yaks.', 'r-encarta'],
    ['q-space', 'A comet, sir, Hale-Bopp, though nobody sent it. It stayed for months, like an unpaid lodger.', 'r-hale-bopp'],
    ['q-news', 'Kalpana Chawla, from Karnal, on the American shuttle. My mother has cut out the picture and put it where my degree used to hang.', 'r-kalpana'],
  ]),

  // c-08, the sysadmin, 1999
  tes('t-08a', 'c-08', 1999, [
    ['q-work', 'We are all fixing dates. Two digits. Some clever man long ago saved two digits, and now I sleep under a desk on account of him.', 'r-y2k'],
    ['q-sky', 'The Sun went out, sir! Just before evening. Birds went home. Our manager went home also. Then it came back and only the birds were embarrassed.', 'r-eclipse-99'],
    ['q-song', 'Whatever Napster gives me. One song in one night, and in the morning it turns out to be a different song.', 'r-napster'],
    ['q-wear', 'Everybody is in a sweatshirt with GAP on the chest, in this heat, because Shah Rukh wore one. Mine says GPA.', 'r-gap-shirt'],
    ['q-sport', 'Sachin at Sharjah. A sandstorm came, everyone lay down, and he got up and hit Australia all round the desert.', 'r-desert-storm'],
    ['q-phone', 'My mobile rings and I look at it with fear. Incoming is also money. I let it ring and I run to the landline.', 'r-mobile-incoming'],
    ['q-books', 'I carry The God of Small Things in my laptop bag. I do not have a laptop. The bag looks better with a book in it.', 'r-god-small-things'],
  ]),
  tes('t-08b', 'c-08', 1999, [
    ['q-computer', 'They cannot count past ninety-nine. I am teaching four hundred of them, one by one, and there is a very firm last date.', 'r-y2k'],
    ['q-games', 'The snake, on the office Nokia. We have a league. I am not proud. I am second.', 'r-snake'],
    ['q-news', 'The eclipse was on every front page. They printed how to look at it and how not to. My uncle did the second one.', 'r-eclipse-99'],
    ['q-internet', 'There is a program where strangers simply give you their songs. I left it on all night and now I own half of a ballad.', 'r-napster'],
    ['q-food', 'Cappuccino. I do not know what it is either. It arrives with a small biscuit and you feel promoted.', 'r-coffee-day'],
    ['q-strangers', 'When Gibbs dropped that catch, the whole tea stall heard what Steve Waugh told him, or says it did. "You have dropped the World Cup."', 'u-gibbs'],
    ['q-film', 'Dilwale Dulhania Le Jayenge is still running. I have changed jobs twice and it has not.', 'r-ddlj'],
    ['q-money', 'Notes with Gandhiji and a silver thread. The ticket man holds mine to the bulb as though I drew it.', 'r-gandhi-notes'],
  ]),

  // c-09, the sysadmin, 2001
  tes('t-09a', 'c-09', 2001, [
    ['q-radio', 'We have private FM now, here in Bangalore. A girl laughs, plays a song, and tells me about the traffic I am sitting in. I have never been so understood.', 'r-radio-city'],
    ['q-tv', 'Kaun Banega Crorepati. My mother knows every answer and has never once picked up the phone to apply.', 'r-kbc'],
    ['q-computer', 'One email came, "I LOVE YOU", and forty engineers opened it. Forty! I had to rebuild the machines and also comfort people.', 'r-iloveyou'],
    ['q-song', 'Napster, while it lasts. The lawyers are at the door. I am downloading like a man packing before a flood.', 'r-napster'],
    ['q-money', 'The thousand-rupee note. I was given one, once. Nobody could break it, so I carried it about for a week like a passport.', 'r-thousand-note'],
    ['q-phone', 'Mobile. But I still pay to be rung up, so everyone I love gets eleven seconds.', 'r-mobile-incoming'],
    ['q-slang', '"Lock kiya jaye?" The auto driver said it to me before he started the meter. I said, "Final."', 'r-kbc'],
    ['q-sport', 'Sharjah, still. New boys join the company and we check first whether they know where they were for the sandstorm.', 'r-desert-storm'],
  ]),
  tes('t-09b', 'c-09', 2001, [
    ['q-internet', 'Mostly we clean up. That love letter virus came as an attachment and mailed itself to everyone you ever knew. Very like my aunt.', 'r-iloveyou'],
    ['q-wear', 'GAP sweatshirts, still, on people who saw that Shah Rukh picture and never recovered.', 'r-gap-shirt'],
    ['q-games', 'Snake. I play it under the table in meetings. I have my own tail and I have eaten it.', 'r-snake'],
    ['q-song', 'Whatever the FM fellow plays. He calls me "dude" and I have started sitting differently.', 'r-radio-city'],
    ['q-news', 'Sachin, whatever he does. He could buy a scooter and it would be page one. After Sharjah we do not argue about it.', 'r-desert-storm'],
    ['q-food', 'Coffee, but at Coffee Day, where it has a foam moustache on it. My father asks what was wrong with the old coffee.', 'r-coffee-day'],
    ['q-gadget', 'Computers, always, though they were all supposed to stop at midnight that new year. They did not. It was a big fuss about nothing, if you ask me.', 'u-y2k-hoax'],
    ['q-books', 'I have reached page ninety of The God of Small Things. I reached it before, also.', 'r-god-small-things'],
  ]),

  // c-10, the schoolchild, 2007
  tes('t-10a', 'c-10', 2007, [
    ['q-school', 'We had to cross out Pluto. With a ruler! Miss said it is not a planet any more. I said sorry to it in the margin.', 'r-pluto'],
    ['q-sport', 'Misbah went like this, scoop, and Sreesanth was under it, and my papa threw the remote. We won! It was only five runs!', 'r-t20-2007'],
    ['q-books', 'The last Harry Potter. I am on chapter nine. If you tell me anything I will scream.', 'r-deathly-hallows'],
    ['q-internet', 'My cousin is on Orkut. She writes scraps to people sitting in the same room as her.', 'r-orkut'],
    ['q-wear', 'Crocs! With holes! Mine are orange. The rain goes in and then the rain goes out.', 'r-crocs'],
    ['q-tv', 'We got a dish, Tata Sky. You press a button and it tells you what is coming. When it rains it tells you nothing.', 'r-tata-sky'],
    ['q-phone', 'Mummy\'s Nokia has a torch. In a power cut we all follow Mummy.', 'r-nokia-1100'],
  ]),
  tes('t-10b', 'c-10', 2007, [
    ['q-sky', 'Pluto got thrown out of the planets, and nobody even asked Pluto. Now there are eight. The rhyme does not work any more.', 'r-pluto'],
    ['q-strangers', 'When we won the Twenty20 cup everybody came out on the road in chappals, even the uncle who does not talk to anyone. He talked to me!', 'r-t20-2007'],
    ['q-slang', '"Give missed call." If I ring one time it means bring the car. If I ring two times it means I forgot my tiffin.', 'r-missed-call'],
    ['q-film', 'Taare Zameen Par. The boy sees letters dancing. My teacher was nice for one full week after.', 'r-taare'],
    ['q-money', 'My nani gave me a ten, but I have seen a thousand-rupee note. I was allowed to hold one corner.', 'r-thousand-note'],
    ['q-line', 'The Queen says, "Mirror, mirror on the wall." I was the mirror in the school play. I had no lines, only foil.', 'u-mirror'],
    ['q-home', 'You will see the dish first, on the balcony, next to Mummy\'s tulsi. Papa turns it a little and shouts, "Now?" and we shout, "No!"', 'r-tata-sky'],
    ['q-games', 'Monopoly. I always want to be the man on the box, with the hat and the monocle.', 'u-monocle'],
  ]),

  // c-11, the schoolchild, 2009
  tes('t-11a', 'c-11', 2009, [
    ['q-song', '"Jai Ho"! It got an Oscar! We did it for annual day and I was in the second row and my dupatta fell on Aman.', 'r-jai-ho'],
    ['q-games', 'FarmVille on Didi\'s Facebook. I have to go home by four or the strawberries will die. Can you write me a note?', 'r-farmville'],
    ['q-space', 'India sent Chandrayaan to the Moon! It goes round and round and takes photos. We drew it with crayons and mine had windows.', 'r-chandrayaan-1'],
    ['q-books', 'Harry Potter, the last one, the fat one. The cover came off so now it is only pages, but good pages.', 'r-deathly-hallows'],
    ['q-news', 'There is a recession. It is a thing where Papa switches off the AC and says "Lehman" like a bad word.', 'r-lehman'],
    ['q-travel', 'My uncle has booked a Nano. It is one lakh! We measured. It will be me, Mummy, Papa, Nani and one leg of my brother.', 'r-nano'],
    ['q-school', 'We learnt that you can see the Great Wall of China from the Moon. I asked if you can see Delhi. Miss said sit down.', 'u-great-wall'],
  ]),
  tes('t-11b', 'c-11', 2009, [
    ['q-internet', 'You make a farm on Facebook and ask everyone for a cow. Papa\'s boss gave us a cow. Papa was very quiet.', 'r-farmville'],
    ['q-sport', 'IPL! They bought the players with money like at a sabzi stall. I wanted Delhi. The cheap ones won, the first time.', 'r-ipl-2008'],
    ['q-song', 'The Oscar one. "Jai Ho." The ice-cream man plays it also, and now I feel hungry when I hear it.', 'r-jai-ho'],
    ['q-wear', 'Crocs. My aunt called them ugly and then she got pink ones. Grown-ups are like this.', 'r-crocs'],
    ['q-phone', 'You do a missed call and they ring you back, because they have balance and you are a child.', 'r-missed-call'],
    ['q-tv', 'We have the dish, so I can pause a cartoon, go to the bathroom, and it waits for me. It is the best thing we own.', 'r-tata-sky'],
    ['q-sky', 'We have eight planets now. There were nine when I was small. I am still upset.', 'r-pluto'],
    ['q-work', 'Papa says at his office they are counting pencils, because a bank fell down in America. I gave him two of my pencils.', 'r-lehman'],
  ]),

  // c-12, the student, 2018
  tes('t-12a', 'c-12', 2018, [
    ['q-money', 'My phone, mostly. Even the chai uncle has a QR code stuck on his kettle. My friend still keeps one dead five-hundred note as a bookmark.', 'r-upi', 'r-note-ban'],
    ['q-tv', 'Sacred Games. Six of us on one bed with one laptop. The warden walked in at the wrong scene. It is always the wrong scene.', 'r-sacred-games'],
    ['q-internet', 'TikTok. The boy from our mess does lip-sync with a ladle and he has eleven thousand followers. I have eleven.', 'r-tiktok'],
    ['q-games', 'PUBG. My roommate shouts "enemy ahead!" in her sleep. I have started saying "copy that" and she calms down.', 'r-pubg'],
    ['q-phone', 'You just call. Everyone has Jio and calls are free, so my mother rings to ask what I am doing and I say, "Talking to you."', 'r-jio'],
    ['q-news', 'People still tell their note-ban stories, sir. Where they stood, how long, who fainted, who got married out of the queue.', 'r-note-ban'],
    ['q-line', '"Luke, I am your father." We say it into a steel tumbler in the mess. It never gets old. We are getting old.', 'u-luke'],
    ['q-books', 'Siddhartha, the Hesse one. The back cover has come off, but everybody on my floor says it is the life of the Buddha. I am on page sixty.', 'u-siddhartha'],
    ['q-school', 'Exam hall, last bench. I drew Newton with the apple bouncing off his head, to fill the space. The diagram got two marks. The physics got one.', 'u-newton-head'],
  ]),
  tes('t-12b', 'c-12', 2018, [
    ['q-gadget', 'It is not even the phone, it is the SIM. Data is so cheap that my grandmother is sending videos of flowers. In HD.', 'r-jio'],
    ['q-space', 'Every Diwali my uncle forwards that NASA photo of India glowing. I like it, I just wish he would not forward it nine times.', 'u-diwali-photo'],
    ['q-tv', 'I finished that Netflix one with the policeman and the gangster in three nights. Then I had a viva. The gangster would have done better.', 'r-sacred-games'],
    ['q-strangers', 'The bank queue, when the notes got cancelled. I met a tailor, a dentist and my future landlord. We shared one umbrella.', 'r-note-ban'],
    ['q-games', 'A hundred people jump from a plane on to an island, and my entire floor is on the same island. Attendance is terrible.', 'r-pubg'],
    ['q-internet', 'Fifteen-second videos. I open it to check one thing and then it is morning.', 'r-tiktok'],
    ['q-wear', 'Fruit of the Loom, from the export-reject pile. My friend swears the label used to have a horn full of fruit. I swear it also, now that she has said it.', 'u-cornucopia'],
    ['q-computer', 'First lecture, first slide: Grace Hopper found a moth in a computer and that is why we say bug. I wrote it down. It is my only note from that course.', 'u-hopper-bug'],
  ]),

  // c-13, the student, 2020
  tes('t-13a', 'c-13', 2020, [
    ['q-home', 'Everyone is in it. All the time. We wipe the milk packets and hang them up to dry like tiny laundry.', 'r-lockdown'],
    ['q-food', 'Dalgona coffee. You beat it till your arm falls off, for a photo. My mother said, "This is just coffee," and she was right.', 'r-dalgona'],
    ['q-wear', 'A mask with small mangoes on it. I have a good one for going out, and going out means the gate.', 'r-masks'],
    ['q-school', 'College is a phone leaning on a pickle jar. Half the class is black squares. One square snores, and we all know which.', 'r-online-class'],
    ['q-sport', 'The World Cup final, still. Tie. Then the super over, tie! Then England won because of fours. My brother has made a presentation about it.', 'r-final-2019'],
    ['q-song', '"Apna time aayega." We used to shout it in the corridor. Now I hum it at the washing machine.', 'r-gully-boy'],
    ['q-slang', '"OK boomer." I said it to my father by mistake. In lockdown. There was nowhere to run.', 'r-ok-boomer'],
    ['q-games', 'PUBG, in the next room, all night. At least somebody in this house is landing somewhere.', 'r-pubg'],
    ['q-books', 'Siddhartha, by Hesse. My mother saw the cover and said good, at last, the life of the Buddha. I have not corrected her because I have not finished it.', 'u-siddhartha'],
  ]),
  tes('t-13b', 'c-13', 2020, [
    ['q-news', 'One evening he came on television, and by midnight the country was shut. I had one week\'s clothes and somebody else\'s charger.', 'r-lockdown'],
    ['q-work', 'My brother does office from the bed. Shirt on top. There is a cat in his meetings, and nobody has claimed it.', 'r-wfh'],
    ['q-money', 'I have not touched a coin in months. I scan, I pay, I sanitise the hand that scanned.', 'r-upi'],
    ['q-film', 'Gully Boy, again. We know all the raps. My grandmother does "Apna time aayega" better than Ranveer.', 'r-gully-boy'],
    ['q-space', 'We sent Vikram to land on the Moon and he went quiet at the last moment. The whole common room sat there in the dark. Nobody wanted to be first to leave.', 'r-chandrayaan-2'],
    ['q-internet', 'TikTok! My aunt learnt a dance in two days and will not stop. I am in the background of most of them, carrying laundry.', 'r-tiktok'],
    ['q-tv', 'We have watched everything. We have watched Sacred Games twice, the second time with my mother, which I do not recommend.', 'r-sacred-games'],
    ['q-journey', 'The Vande Bharat. I rode it once, before all this. The doors shut by themselves and a man behind me clapped.', 'r-vande-bharat'],
    ['q-computer', 'Our professor told the moth story again, through a very bad microphone. Grace Hopper, the moth, the first bug. Then he froze, with his mouth open.', 'u-hopper-bug'],
  ]),

  // c-14, the visitor, 2029
  tes('t-14a', 'c-14', 2029, [
    ['q-money', 'I hum. Four notes, and the shop knows me. This week I have a cold, so technically I am bankrupt.', 's-hum-pay'],
    ['q-film', 'The Long Ferry. Nine hours, two lunches. The man beside me is now my dentist. That is what it does to a hall.', 's-long-film'],
    ['q-games', 'Ludo, in a stadium. They show the dice in slow motion. I have lost my voice over a four.', 's-ludo-league'],
    ['q-slang', '"I am buffering." You lift one finger and people wait. It has saved my marriage and I am not married.', 's-buffering'],
    ['q-work', 'I audit memories. This morning, a company that began in a garage. There was no garage. There was an uncle with a flat.', 's-memory-audit'],
    ['q-food', 'Mangoes with papers. Mine had a serial number and a birthplace. It tasted of being checked.', 's-mango-licence'],
    ['q-computer', 'Mine is slow, on purpose. I asked it something on Monday. It is Thursday and it has cleared its throat.', 's-slow-answer'],
  ]),
  tes('t-14b', 'c-14', 2029, [
    ['q-travel', 'By ferry. It steers itself and apologises when it is late, in lovely Malayalam. I have started being late just to compete.', 's-water-metro'],
    ['q-phone', 'You touch the bead behind your ear and nod. Everybody on the jetty is nodding. You would think we all agreed on something.', 's-ear-phone'],
    ['q-wear', 'Mended things. This elbow is from a very good mender. New clothes are for people with something to hide.', 's-mending'],
    ['q-sport', 'The Moonlight Test. Five nights, a ball like a firefly, and nobody won. We went home so happy.', 's-night-cricket'],
    ['q-line', '"Houston, we have a problem." Old, I know. I said it when the ferry apologised twice in a row.', 'u-houston'],
    ['q-film', 'The nine-hour one with the boat. Take a cushion. By the second lunch you will be sharing it with somebody\'s grandmother.', 's-long-film'],
    ['q-song', 'Forty minutes of rain on a tin roof. Then one line, one voice. My whole tram missed its stop waiting for it.', 's-rain-song'],
    ['q-school', 'They write exams with ink, by hand, inside a glass room. My nephew asked me what a nib is. I was so happy I cried.', 's-glass-school'],
  ]),

  // c-15, the visitor, 2032
  tes('t-15a', 'c-15', 2032, [
    ['q-home', 'Quiet Hour, every night at nine. All the screens go off, and you hear the building breathe. Somebody on the sixth floor is learning the flute. Badly.', 's-quiet-hour'],
    ['q-space', 'A postbox. On the Moon, yes. I sent my aunt a card. It took four months and she complained about the handwriting.', 's-moon-post'],
    ['q-tv', 'One tea stall, all day, no talking. On Tuesday the milk boiled over and my sister rang me about it, breathless.', 's-window-tv'],
    ['q-books', 'Novels with the last chapter empty. I gave mine a wedding. The man on the ferry gave his a fire. We swapped.', 's-paper-novel'],
    ['q-computer', 'It thinks for a day before it answers. It sent me one word on Tuesday. The word was "perhaps", and it was right.', 's-slow-answer'],
    ['q-money', 'A tune. Mine is four notes, in the key of my grandmother. Do not hum it, please, that is my rent.', 's-hum-pay'],
    ['q-work', 'Checking the good old days. People are very angry when the good old days are missing a receipt.', 's-memory-audit'],
  ]),
  tes('t-15b', 'c-15', 2032, [
    ['q-news', 'The queue for the Moon post. It went round the block twice. A man was selling tea and small envelopes.', 's-moon-post'],
    ['q-books', 'You buy a story and finish it yourself. I am on my third ending. In this one the dog is all right.', 's-paper-novel'],
    ['q-slang', '"Buffering." I said it at my own birthday. They all waited, with the candles going.', 's-buffering'],
    ['q-travel', 'The ferry with the good manners. Yesterday it said sorry to a heron.', 's-water-metro'],
    ['q-song', 'It rains on a tin roof for forty minutes, and then she sings one line. If you talk during the rain, people stop inviting you.', 's-rain-song'],
    ['q-sport', 'That Test they played by moonlight. I was in the ferry queue when it ended in a draw, and strangers hugged me.', 's-night-cricket'],
    ['q-phone', 'I touch the bead and I nod. If I nod at you by mistake, please accept it.', 's-ear-phone'],
    ['q-wear', 'My coat has eleven patches. A twelfth would be showing off.', 's-mending'],
    ['q-film', '"Houston, we have a problem." My grandfather did the voice at every meal. That film was older than I am, and he knew it backwards.', 'u-houston'],
  ]),
];
