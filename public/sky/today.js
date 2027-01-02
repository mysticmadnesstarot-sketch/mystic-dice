// Today, in a page you can use: a line for the day, five parts of life scored from the real sky (and from the birth
// chart when there is one), a do and a don't, and what is behind it all. Pure: the same day always reads the same.
// The voice is the app's, with a dry sense of humor (docs/VOICE.md, "The daily page").
import { SIGNS, signIndex, skySnapshot, nextStation, nextMoonIngress, findAspects, phaseNameFromAngle, norm } from './ephemeris.js?v=2';
import { chartFor, transits } from './natal.js?v=7';
import { daySky, dayStart } from './day.js?v=157';

export const AREAS = ['Love', 'Work', 'Mind', 'Energy', 'Intuition'];
export const LEVELS = ['', 'Rough', 'Touchy', 'Steady', 'Good', 'Wide open'];
// Which planets speak for which part of life, and how loudly
const SPEAKS = {
  Love: { Venus: 1, Moon: 0.5, Mars: 0.3, Jupiter: 0.2 },
  Work: { Saturn: 1, Sun: 0.6, Mars: 0.4, Jupiter: 0.5 },
  Mind: { Mercury: 1, Uranus: 0.45, Jupiter: 0.3, Moon: 0.25 },
  Energy: { Mars: 1, Sun: 0.8, Pluto: 0.35, Moon: 0.25 },
  Intuition: { Moon: 0.8, Neptune: 1, Pluto: 0.4 },
};
const SUITS_IT = { Love: ['Libra', 'Taurus', 'Cancer', 'Leo'], Work: ['Capricorn', 'Virgo', 'Taurus'], Mind: ['Gemini', 'Aquarius', 'Virgo', 'Libra'], Energy: ['Aries', 'Leo', 'Sagittarius'], Intuition: ['Pisces', 'Scorpio', 'Cancer'] };
const STRAINS_IT = { Love: ['Virgo', 'Scorpio'], Work: ['Pisces', 'Cancer'], Mind: ['Pisces', 'Scorpio'], Energy: ['Pisces', 'Cancer', 'Capricorn'], Intuition: ['Gemini', 'Aries', 'Capricorn'] };
const SLOW = new Set(['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);
const KIND = { Venus: 1, Jupiter: 1, Sun: 0.5, Mercury: 0.4, Moon: 0.4, Uranus: -0.2, Neptune: 0.1, Mars: -0.6, Saturn: -0.8, Pluto: -0.6 };
const TONE = { 'is sextile': 0.75, trines: 1, squares: -1, opposes: -0.8 };

// What each planet stands for, in words people use
const NOW = { Sun: 'Attention', Moon: 'The mood', Mercury: 'Conversation', Venus: 'Affection', Mars: 'Drive', Jupiter: 'Big ideas', Saturn: 'Responsibility', Uranus: 'The unexpected', Neptune: 'Daydreaming', Pluto: 'The power struggle' };
const YOUR = { Sun: 'your pride', Moon: 'your feelings', Mercury: 'your head', Venus: 'your heart', Mars: 'your temper', Jupiter: 'your optimism', Saturn: 'your standards', Uranus: 'your independent streak', Neptune: 'your imagination', Pluto: 'your need for control' };
const DOES = { meets: ['is right on top of', 'are right on top of'], 'is sextile': ['is opening a door for', 'are opening a door for'], trines: ['is getting along with', 'are getting along with'], squares: ['is picking a fight with', 'are picking a fight with'], opposes: ['is pulling against', 'are pulling against'] };
const lower = (s) => s[0].toLowerCase() + s.slice(1);
const named = (n) => (n === 'Sun' || n === 'Moon' ? `the ${n}` : n);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const LINES = {
  Love: {
    low: ['A short reply can mean many things. Ask rather than assume.', 'Say what you want before you’re annoyed you didn’t get it.', 'Notice whether keeping score is helping you get what you need.', 'Even a small frustration can carry more weight when you’re tired.', 'Don’t test people who don’t know there’s a test.', 'They can’t hear your tone over text.', 'Give it a night before you decide what it meant.', 'You want reassurance. Ask for that, by name.'],
    mid: ['Nothing dramatic. Enjoy it for once.', 'A normal day with people you like is the whole point.', 'Reply to the friend you’ve been meaning to reply to.', 'A small kindness, no audience.', 'Be as nice to them as you are to their dog.', 'Ask a second question. People light up.', 'Fine is fine. Not everything needs a talk.', 'Notice the small kindnesses you receive.'],
    high: ['Say the nice thing out loud. It’s free.', 'Leave a little room for connection today.', 'Good day to go first.', 'Make the plan. With a time and everything.', 'Let your warmth do some of the talking.', 'Tell them. Worst case, it’s a great story.', 'Let someone do something for you without apologizing.', 'Wear the good one, just because you like it.'],
  },
  Work: {
    low: ['Do the boring one first. It’s the one bothering you.', 'Not your best work. Finished still beats perfect.', 'Everything’s taking longer. That’s the job, not you.', 'Read the email again before you answer the email.', 'You said yes to too much. Start with one no.', 'Someone will move the goalposts. Write down where they were.', 'It’s a slog. Slogs end.', 'Ask about the deadline. It may be imaginary.'],
    mid: ['Steady wins, and nobody claps. Do it anyway.', 'One real thing, then the little things.', 'Clear the small stuff while nobody’s looking.', 'You know what to do. You’re just enjoying not doing it.', 'Good day for a list. Better day for crossing one thing off.', 'Nobody needs the update. They need the thing.', 'Finish something from last week.', 'Head down, snacks close.'],
    high: ['Ask for the thing. Use a number.', 'You’re good at this. Act like you know.', 'People will actually listen. Have a point ready.', 'Start the one you’ve been circling.', 'You’ve got momentum. Don’t spend it on email.', 'Send it. It’s been ready.', 'Aim a size bigger than feels polite.', 'Your weird idea is the good one.'],
  },
  Mind: {
    low: ['You’re arguing with someone who isn’t in the room.', 'Don’t trust a thought you had lying down.', 'Reread it. You skipped the word “not.”', 'Forty tabs open, and one of them is playing music.', 'Thinking about it more won’t help. You’ve checked.', 'Misunderstandings are likely. Use more words.', 'Sleep on it. That’s the whole plan.', 'You’re not wrong. You’re just loud about it.'],
    mid: ['Clear enough. Don’t overthink it, and don’t overthink that.', 'Write it down. You will not remember.', 'Good day to learn how something works.', 'One conversation at a time.', 'Your first answer was fine.', 'Ask the obvious question. Everyone’s wondering.', 'Read something longer than a caption.', 'Change your mind if you’d like. It’s yours.'],
    high: ['You’re quick today. Let everyone else catch up.', 'The right words show up. Use them on something that matters.', 'You’ll figure it out. Probably in the shower.', 'Have the conversation you’ve been rehearsing.', 'Good ideas come in bunches. Keep a pen on you.', 'You’ll see the pattern before anyone says it.', 'Explain it to someone. That’s when you’ll get it.', 'Say less. It’ll land harder.'],
  },
  Energy: {
    low: ['Low battery. Stop running the big apps.', 'You’re not lazy. It’s {weekday}.', 'Pick two things. The rest can be sad about it.', 'Short fuse. Walk it off before you talk it out.', 'Rest counts even when you didn’t earn it.', 'Cancel one thing. Feel the relief. Remember that.', 'Don’t start a project at 10 PM.', 'Your body has sent several emails about this. Open one.'],
    mid: ['Enough in the tank for what matters. Not for a detour.', 'Go outside. It’s still there.', 'Move a little. Nobody’s timing you.', 'Pace yourself. The day’s longer than it looks.', 'Do it now, while you still feel like it.', 'Make room for a quiet moment before the next task.', 'Save a little for tonight.', 'Stretch. You’ve been shaped like a chair for hours.'],
    high: ['Lots of fuel. Point it at something.', 'Do the hard one. You’ve got it in you today.', 'Move first, plan second.', 'Take the stairs, start the thing, call them back.', 'You could clean the whole house. You could also have fun.', 'Go. You can be sensible tomorrow.', 'Say yes to whatever involves shoes.', 'Race someone. Win quietly.'],
  },
  Intuition: {
    low: ['That’s not a sign. That’s nerves in a nice coat.', 'Your gut’s loud and a little wrong. Check the facts.', 'Foggy in there. Don’t make it mean something.', 'Not everything’s a message. Some things are just {weekday}.', 'Ask the cards one question, not the same one five times.', 'You’re picking up everyone’s mood. Put some of it back.', 'Wait for the second feeling. The first one’s tired.', 'If you’re unsure, that’s your answer for now.'],
    mid: ['You’ll know. Give it a minute.', 'Notice what you keep noticing.', 'Draw one card. One.', 'Quiet in there, in a good way.', 'Your dreams are doing paperwork. Let them.', 'Trust it a little. Check it a little.', 'Something’s forming. No need to poke it.', 'Write down the odd detail.'],
    high: ['Notice what keeps drawing your attention.', 'Consider your first instinct alongside what you know.', 'Listen closely without assuming what someone means.', 'Good day to draw cards. Ask something real.', 'A hunch can be worth exploring. You choose the next step.', 'Pay attention to what shows up twice.', 'If a dream stays with you, explore what it brings up.', 'Notice what you bring into a room as well as what you pick up.'],
  },
};

const HEADS = {
  Sun: [['Not everyone has to get it.', 'You’re allowed to be seen trying.', 'Being right isn’t the same as being done.', 'Stop auditioning for people who hired you.'], ['Take up the whole chair.', 'You look like you know what you’re doing. Go with it.', 'Good light today. Stand in it.', 'Be obvious about what you like.']],
  Moon: [['It’s a mood. It isn’t a prophecy.', 'Feel it. Don’t reply-all with it.', 'You’re not over it. That’s allowed.', 'Big feelings, small room.'], ['Soft day. Don’t toughen it up.', 'Go where you don’t have to explain yourself.', 'Call whoever feels like home.', 'You’re easier to be around than you think.']],
  Mercury: [['Say it plainly or say it later.', 'That text can stay a draft.', 'You’re explaining it to the wrong person.', 'Read it twice. Then once more, slower.'], ['Ask the question. Leave room for an honest answer.', 'You’ve got the words today. Spend them well.', 'Someone needs to hear how you see it.', 'Small talk can open into something deeper.']],
  Venus: [['Wanting it isn’t the same as needing it.', 'Notice the feeling before reaching for something new.', 'You can like them and still leave on time.', 'Love isn’t a group project you do alone.'], ['Let it be nice.', 'Enjoy something beautiful, just for yourself.', 'Make room to appreciate the people who matter to you.', 'Make one thing beautiful on purpose.']],
  Mars: [['Pick one fight. Preferably none.', 'You’re not mad about the dishes.', 'Slow down. Nobody’s chasing you.', 'Unclench your jaw. Yes, now.'], ['Do it before you talk yourself out of it.', 'Go first.', 'Less planning. More shoes.', 'Finish what you keep describing.']],
  Jupiter: [['You promised a lot. Check the calendar.', 'Bigger isn’t the plan. It’s just bigger.', 'Enough is a real amount.', 'You’re being generous with time you don’t have.'], ['Consider the opportunity that stretches you.', 'Stay open to unexpected possibilities.', 'Think larger. No, larger.', 'Leave room for a good surprise.']],
  Saturn: [['It’s not personal. It’s paperwork.', 'You can’t skip this part. You can do it badly once.', 'The rule is annoying and also correct.', 'Carry one thing at a time.'], ['Boring habits are about to look like talent.', 'Do the grown-up thing. Get a little prize.', 'Slow is working.', 'Keep the promise you made to yourself.']],
  Uranus: [['Plans are a suggestion today.', 'Don’t cut your own bangs.', 'Change something small before you change everything.'], ['Take the odd way home.', 'Do it differently and don’t explain why.', 'Surprise yourself. Nobody else is looking.']],
  Neptune: [['If it’s vague, it’s not a yes.', 'You’re filling in the blanks. Ask instead.', 'Romantic. Also, read the terms.'], ['Stare out a window. It counts.', 'Make something useless and lovely.', 'Let the song play to the end.']],
  Pluto: [['Let go of the rope. The other end’s empty.', 'You don’t have to win it to be done with it.', 'Stop checking. You know what’s there.'], ['Say the true thing quietly.', 'Throw out one thing you’ve outgrown.', 'You’re stronger than the version they remember.']],
};
// A little scene from the day: the quirky part (Matthew, 2026-12-29: "quirky life descriptions like co-star"). Ours, and
// always about something small. First the days that planet is making it hard, then the days it is making it easy.
export const STORY = {
  Sun: [['You’ll tell a story and someone will check their phone at the good part. Finish it for the dog.', 'You’ve been rehearsing being casual about this since breakfast. It shows, and it’s fine.', 'Somebody’s going to get credit for your idea. You’ll get credit for being so calm about it.', 'You’re waiting to be noticed by someone who hasn’t noticed their own shoelace.', 'You’ll wave back at someone who was waving at someone else. Commit to it.'], ['You’ll walk into a room like you know where the light switch is. You do.', 'A stranger will ask you for directions. You’ve got that kind of face today.', 'The outfit works. Even the sock thing.', 'Someone will repeat your joke later and forget to say it was yours. That’s fame.', 'You’ll parallel park in one go. Nobody will see it. Carry it with you.']],
  Moon: [['You’ll get misty over a commercial for paper towels. It’s not about the paper towels.', 'You’ll say “I’m fine” in the voice of someone closing a cabinet.', 'Somebody’s tone is going to live in your head until about 4 PM.', 'You want to cancel the plans and also be missed. Both are on the schedule.', 'You’ll reorganize one drawer instead of making one phone call.'], ['Someone will send you a picture of a bird because it made them think of you.', 'You’ll hear a song you forgot you loved and sit in the parked car until it’s over.', 'The good blanket’s free. Take it as a sign, just this once.', 'You’ll know who’s calling before you look. Answer anyway.', 'Somebody’s going to feel better after talking to you and not know why. You’ll know.']],
  Mercury: [['You’ll type three paragraphs, delete them, and send “sounds good.”', 'You’ll walk into a room and forget why. The room won’t tell you.', 'You’ll explain it perfectly, later, to the bathroom mirror.', 'You’re going to think “as per my last email.” Keep it in there.', 'Two people will give you two versions. Both of them were there.'], ['The right word will show up on time. Not at 3 AM. On time.', 'The person you’ve been meaning to call is going to call. Act surprised.', 'You’ll find the thing you lost last week, in the first place you looked.', 'Someone will say “that’s exactly it.” Write down whatever you just said.', 'Two minutes in a hallway will do more than the whole meeting.']],
  Venus: [['You’ll put eleven things in a cart and close the tab. That was the fun part.', 'You’re reading their “haha” like it’s an ancient text. It’s a “haha.”', 'You’ll get dressed, look in the mirror, and start over. The first one was right.', 'Someone will be nice to you in a way you didn’t order. Try it before you send it back.', 'You want flowers without having to mention flowers. Mention flowers.'], ['Someone thinks you’re lovely and is being extremely normal about it.', 'You’ll buy a candle you don’t need. It’s been waiting for you.', 'The light’s going to hit your place just right around four. Be there.', 'You’ll get a compliment from someone who doesn’t hand them out. Don’t argue.', 'You and a stranger will share a look about the same ridiculous thing. That counts.']],
  Mars: [['You’ll close a drawer harder than the drawer deserved.', 'Someone will walk very slowly in front of you with nowhere to be. That’s the whole test.', 'You’re about to win an argument nobody else knew was happening.', 'Someone will say “calm down” and you’ll become weather. Consider a walk.', 'The jar won’t open. It isn’t about the jar.'], ['You’ll carry all the bags in one trip. Somewhere, a crowd goes wild.', 'The thing you’ve been putting off for months is going to take eleven minutes.', 'You’ll be up before the alarm, smug and unbearable. Enjoy it.', 'You’re walking like there’s a soundtrack. There is. Keep going.', 'You’ll fix something with a butter knife. You know you will.']],
  Jupiter: [['You’ve said “we should get together” to nine people. Two of them wrote it down.', 'You’ll say “how hard can it be” out loud, near witnesses.', 'You’re eleven tabs into a hobby you haven’t started.', 'You’re about to volunteer for something with a group chat. Read that again.', 'You packed for every version of the trip except the one you’re on.'], ['The long shot’s looking at you like you’re the long shot. Go say hi.', 'You’ll get the good parking spot, and you’ll be a little strange about it.', 'Someone will say “you should really do that for a living.” File that.', 'You’ll laugh at the wrong moment and it’ll turn out to be the right one.', 'A door you’ve been pushing on is about to say “pull.”']],
  Saturn: [['You’ll be the only one who read the instructions. It’s lonely up there.', 'You’re going to be on hold long enough to learn the harmony.', 'They left the group project to the responsible one. Look around. It’s you.', 'You’ll find a note in your own handwriting that just says “important.”', 'The printer knows. Be polite to it.'], ['You’ll cross off something that’s been on the list so long it had a nickname.', 'Past you left present you a favor. It’s in the folder you labeled like a grown-up.', 'You’ll say “no, thank you” and the sky will stay exactly where it is.', 'Someone will ask how you stay so organized. Don’t let them see the closet.', 'You’ll be early. Walk around the block like a celebrity.']],
  Uranus: [['Your plan will survive until about 9:40. Have a second one and don’t name it.', 'The Wi-Fi’s going to have feelings today. So is everyone on it.', 'You’re one video away from rearranging the furniture at midnight.', 'You’ll say something true at a very strange moment. Let it sit there.'], ['You’ll take a wrong turn and find the good bakery.', 'The odd one at the party is the one you’ll still know in ten years.', 'You’ll solve it while doing something completely unrelated with your hands full.', 'You’ll wear the thing. The thing works. People will ask about the thing.']],
  Neptune: [['You’ll miss your turn thinking about a conversation from 2014.', 'You agreed to something while nodding. Find out what.', 'You’re fond of a version of this that lives mostly in your head. Nice place, though.', 'You’ll put your keys somewhere clever. You’ll meet them again.'], ['You’ll stare out a window like you’re in a music video. Somebody should be filming.', 'You’ll remember last night’s dream in the middle of a very boring sentence.', 'A cloud’s going to look exactly like something. Tell whoever’s next to you.', 'You’ll hum something all day, and it’ll turn out to be yours.']],
  Pluto: [['You’ll type their name in the search bar. The search bar is not your friend.', 'You’ve carried that box through three moves. It’s still the same box.', 'You’ll want the last word. The last word is “okay.”', 'You’re holding a grudge that’s older than your phone. Both could use an update.'], ['You’ll delete the photo, the app or the number. It’ll feel like opening a window.', 'You’ll say one honest sentence, and the whole room will sit differently.', 'You’ll find an old picture and be proud of that kid.', 'Something that used to ruin your week is about to get one raised eyebrow.']],
};
const STORY_ON = [
  [/eclipse/i, ['Everyone’s plot is thickening at once. Be a side character today.', 'You’ll want to announce something. Tell a houseplant first.']],
  [/^New Moon/, ['You’ll open a fresh notebook and be scared of page one. Start on page two.', 'Make a wish like you’re ordering at a counter. Specific, polite, next.']],
  [/^Full Moon/, ['Everybody’s a little extra today, including the dog. Especially the dog.', 'You’ll say the thing you were saving. It was getting heavy.']],
  [/^First quarter/, ['You’re at the part where it’s just work. That’s the middle. Keep going.', 'You’ll look at the plan and wonder who wrote it. You did. They had a point.']],
  [/^Last quarter/, ['You’ll clean out one bag and find a version of yourself from March.', 'You’ll unsubscribe from something and feel like royalty.']],
  [/^Mercury turns retrograde/, ['Your phone, your calendar and your cousin will all say different times. Go with the cousin.']],
  [/^Mercury turns direct/, ['A message you’d given up on is putting its shoes back on.']],
];
// Days the sky picks the headline itself
const OCCASION = [
  [/eclipse/i, ['Big sky today. Small decisions.', 'Eclipse. Let it be weird and don’t sign anything.']],
  [/^New Moon/, ['Start something. Tell no one yet.', 'Blank page. Don’t fill it out of panic.']],
  [/^Full Moon/, ['Everything’s lit up, including the mess.', 'You can see it now. Be kind about it.']],
  [/^First quarter/, ['Push a little. This is the uphill part.', 'It’s supposed to take effort now.']],
  [/^Last quarter/, ['Put one thing down. You’ve carried it enough.', 'Edit. Don’t add.']],
  [/^Mercury turns retrograde/, ['Mercury’s retrograde. Read it twice, blame nobody.']],
  [/^Mercury turns direct/, ['Mercury’s moving again. Send the thing.']],
];
const MOON_IN = { Aries: 'so everyone’s in a hurry', Taurus: 'so nobody moves until they’re ready', Gemini: 'so everyone’s talking', Cancer: 'so staying home sounds good', Leo: 'so everyone wants to be noticed', Virgo: 'so everyone’s a critic', Libra: 'so nobody can pick a place', Scorpio: 'so nobody’s saying the whole thing', Sagittarius: 'so everyone’s promising too much', Capricorn: 'so everyone’s acting like the boss', Aquarius: 'so everyone’s a little elsewhere', Pisces: 'so everything feels like a song' };

const DO = {
  Love: ['Saying it first', 'Compliments, specific ones', 'Old friends', 'Long hugs', 'Making the reservation', 'The voice memo reply', 'Holding hands', 'Remembering birthdays'],
  Work: ['The hard email', 'Asking for more', 'Finishing', 'Showing your work', 'One uninterrupted hour', 'Saying “I made this”', 'Pitching it', 'Invoices'],
  Mind: ['Asking why', 'Writing it by hand', 'Libraries', 'Long articles', 'Crosswords', 'Notes to self', 'Listening', 'Explaining it badly first'],
  Energy: ['Stairs', 'Dancing in the kitchen', 'Morning light', 'One trip, all the bags', 'Loud music', 'Walking there', 'Digging in dirt', 'Going early'],
  Intuition: ['One card', 'Candles', 'Naps', 'Writing down the dream', 'Silence', 'The long way home', 'Sitting by a window', 'Moon-watching'],
};
const DONT = {
  Love: ['Testing people', 'Scrolling their photos', '“K.”', 'Keeping score', 'Advice nobody asked for', 'Rereading the chat', 'Making them guess', 'Being “fine”'],
  Work: ['Reply-all', 'Meetings about meetings', 'Volunteering', '“Quick question”', 'New software', 'Perfect', 'Doing it for them', 'Starting over'],
  Mind: ['Comment sections', 'Deciding after 10 PM', 'Rehearsing arguments', 'Looking it up again', 'Sarcasm over text', 'Multitasking', 'Guessing', 'Explaining yourself'],
  Energy: ['Third coffee', 'Cutting your own hair', 'Slamming cabinets', 'Saying yes twice', 'Midnight projects', 'Rushing', 'Traffic, emotionally', 'Lifting with your back'],
  Intuition: ['Asking the deck again', 'Reading into it', 'Your ex’s horoscope', 'Omens in the parking lot', 'Borrowed moods', 'Big conclusions', 'Doomscrolling', 'Vague yeses'],
};
const SIGN_DO = { Aries: ['Going first', 'Short lists'], Taurus: ['Soft clothes', 'Slow mornings'], Gemini: ['Errands with a podcast', 'Texting back'], Cancer: ['Soup', 'Staying in'], Leo: ['The good outfit', 'Taking the compliment'], Virgo: ['Clean sheets', 'Fixing the drawer'], Libra: ['Fresh flowers', 'Asking what they want'], Scorpio: ['The honest version', 'Closing the door'], Sagittarius: ['Booking it', 'The long story'], Capricorn: ['An early start', 'Doing it properly'], Aquarius: ['Your strange friend', 'A different route'], Pisces: ['A long bath', 'Crying at an ad'] };
const SIGN_DONT = { Aries: ['Waiting for permission', 'Picking at it'], Taurus: ['Impulse furniture', 'Being rushed'], Gemini: ['Gossip you’d deny', 'Losing your keys'], Cancer: ['Old photos after dark', 'Guilt'], Leo: ['Fishing for it', 'Sulking'], Virgo: ['Fixing people', 'One more revision'], Libra: ['Deciding by poll', '“Whatever you want”'], Scorpio: ['Snooping', 'Holding on to it'], Sagittarius: ['Overpromising', '“Five minutes away”'], Capricorn: ['Working through lunch', 'Bragging about being tired'], Aquarius: ['Being above it', 'Contrarian for sport'], Pisces: ['Carrying their mood', 'Saying yes to be nice'] };

// About how often two planets make the same angle (counted over twenty years of tables)
const OFTEN = (a, b, verb) => {
  const has = (n) => a === n || b === n, half = verb === 'meets' || verb === 'opposes';
  if (SLOW.has(a) && SLOW.has(b)) return 'This one takes years to come around.';
  if (has('Sun') && has('Mercury')) return 'Every couple of months.';
  if (has('Mars')) return half ? 'Every couple of years.' : 'About once a year.';
  return half ? 'About once a year.' : 'About twice a year.';
};

// How the scores fall over a few years of days, so every level gets its share (tools/tests/today.test.mjs keeps it honest)
const CUTS = { sky: [-0.7, -0.2, 0.43, 1.02], you: [-1.45, -0.35, 0.85, 1.95] };
const level = (score, cuts) => 1 + cuts.filter((c) => score > c).length;

export const tone = (t) => (t.verb === 'meets' ? (KIND[t.a] + KIND[t.b]) / 2 : TONE[t.verb]);

/** One plain sentence for what two planets are doing. */
export const plainly = (t) => `${NOW[t.a]} ${DOES[t.verb][t.a === 'Jupiter' ? 1 : 0]} ${t.your ? YOUR[t.b] : lower(NOW[t.b])}.`;
export const exactly = (t) => `${cap(named(t.a))} ${t.verb} ${t.your ? `your ${t.b}` : named(t.b)}`;

/** day: 'YYYY-MM-DD'. natal: a saved birth record, or null. */
export function dayPage(A, day, { natal = null, now = new Date() } = {}) {
  const start = dayStart(day), noon = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);
  const turn = Math.round(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) / 864e5); // the same number all day, one more tomorrow
  const pick = (list, salt = 0) => list[(((turn * 5 + salt * 7) % list.length) + list.length) % list.length];
  const s = daySky(A, day, { natal, now, most: 3 });
  const bodies = skySnapshot(A, noon, { includeOuter: true }).bodies;
  const moon = { ...s.moon, sign: SIGNS[signIndex(bodies.find((b) => b.name === 'Moon').lon)].name };

  const touches = [];
  for (const t of findAspects(bodies, null, 5)) {
    const fast = t.a === 'Moon' || t.b === 'Moon', reach = fast ? 5 : 2.5;
    if (t.orb > reach) continue;
    const [a, b] = t.b === 'Moon' ? [t.b, t.a] : [t.a, t.b];
    touches.push({ a, b, verb: t.verb, your: false, off: t.orb, size: (1 - t.orb / reach) * (SLOW.has(a) && SLOW.has(b) ? 0.2 : fast ? 0.9 : 1) });
  }
  let chart = null;
  if (natal) { try { chart = chartFor(A, natal); } catch { chart = null; } }
  if (chart) for (const t of transits(bodies, chart, 4)) {
    const reach = t.now === 'Moon' ? 4 : 2;
    if (t.off > reach) continue;
    touches.push({ a: t.now, b: t.then, verb: t.verb, your: true, off: t.off, size: (1 - t.off / reach) * (SLOW.has(t.now) && SLOW.has(t.then) ? 0.35 : 1.5) });
  }

  const back = bodies.filter((b) => b.retro).map((b) => b.name);
  const weekday = start.toLocaleDateString('en-US', { weekday: 'long' });
  const waxing = s.moon.angle < 180;
  const areas = AREAS.map((name, i) => {
    const speaks = SPEAKS[name];
    const felt = touches.map((t) => ({ t, v: tone(t) * t.size * Math.max(speaks[t.a] || 0, speaks[t.b] || 0) })).filter((x) => Math.abs(x.v) > 0.02);
    let score = felt.reduce((n, x) => n + x.v, 0);
    if (SUITS_IT[name].includes(moon.sign)) score += 0.35;
    if (STRAINS_IT[name].includes(moon.sign)) score -= 0.35;
    if ((name === 'Mind' && back.includes('Mercury')) || (name === 'Love' && back.includes('Venus')) || (name === 'Energy' && back.includes('Mars'))) score -= 0.5;
    if (name === 'Energy') score += waxing ? 0.15 : -0.15;
    const at = level(score, chart ? CUTS.you : CUTS.sky), band = at < 3 ? 'low' : at > 3 ? 'high' : 'mid';
    return { name, level: at, band, word: LEVELS[at], score, felt, line: pick(LINES[name][band], i).replace('{weekday}', weekday) };
  });
  // What is behind each: the strongest pull in the direction it went, and a different one for each where there is a choice
  const told = new Set();
  for (const a of [...areas].sort((x, y) => Math.abs(y.score) - Math.abs(x.score))) {
    const way = a.band === 'low' ? -1 : a.band === 'high' ? 1 : 0;
    const said = a.felt.filter((x) => !way || x.v * way > 0).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
    const first = said.find((x) => !told.has(exactly(x.t)) && Math.abs(x.v) >= Math.abs(said[0].v) * 0.4) || said[0];
    if (first) told.add(exactly(first.t));
    a.why = first ? plainly(first.t) : `The Moon’s in ${moon.sign}, ${MOON_IN[moon.sign]}.`;
    a.exact = first ? exactly(first.t) : '';
    delete a.felt;
  }

  // The headline goes to the sky's own occasions first, then to whatever is pressing hardest
  const occasion = s.sky.map((x) => OCCASION.find(([re]) => re.test(x.text))).find(Boolean);
  const top = [...touches].filter((t) => !(SLOW.has(t.a) && SLOW.has(t.b) && !t.your)).sort((x, y) => Math.abs(tone(y)) * y.size - Math.abs(tone(x)) * x.size)[0] || null;
  const about = top && (top.a === 'Moon' ? top.b : top.a);
  const headline = occasion ? pick(occasion[1]) : top ? pick(HEADS[about][tone(top) < 0 ? 0 : 1]) : pick(HEADS.Moon[1]);
  const tell = (list) => list[(((turn * 3) % list.length) + list.length) % list.length]; // a different step, so five stories all get their day
  const story = occasion ? tell(STORY_ON.find(([re]) => re.source === occasion[0].source)[1]) : top ? tell(STORY[about][tone(top) < 0 ? 0 : 1]) : tell(STORY.Moon[1]);
  const behind = occasion ? s.sky.find((x) => occasion[0].test(x.text)).text : top ? exactly(top) : `The Moon’s in ${moon.sign}`;

  const best = [...areas].sort((x, y) => y.score - x.score), worst = [...best].reverse();
  const dos = [pick(DO[best[0].name], 1), pick(SIGN_DO[moon.sign]), pick(DO[best[1].name], 2)];
  const donts = [pick(DONT[worst[0].name], 1), pick(DONT[worst[1].name], 2), pick(SIGN_DONT[moon.sign])];

  // What makes today different from yesterday
  const event = s.sky[0] || null, pair = event && touches.find((t) => !t.your && exactly(t) === event.text);
  const standout = event ? { text: event.text, more: pair ? OFTEN(pair.a, pair.b, pair.verb) : event.more } : null;
  return { day, today: s.today, moon, headline, story, behind, plain: !occasion && top ? plainly(top) : '', areas, dos, donts, standout, back, personal: Boolean(chart), mood: `The Moon’s in ${moon.sign}, ${MOON_IN[moon.sign]}.` };
}

/** The dates worth knowing: slower to work out, so only the full page asks. */
export function skyDates(A, day, { now = new Date() } = {}) {
  const start = dayStart(day), noon = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);
  const at = now >= start && now - start < 864e5 ? now : noon;
  const move = nextMoonIngress(A, at), bodies = skySnapshot(A, at, { includeOuter: true }).bodies;
  const lit = Math.round((1 - Math.cos(norm(A.MoonPhase(at)) * Math.PI / 180)) * 50);
  return {
    lit, phase: phaseNameFromAngle(A.MoonPhase(at)), waxing: norm(A.MoonPhase(at)) < 180,
    moon: { sign: SIGNS[signIndex(bodies.find((b) => b.name === 'Moon').lon)].name, until: move?.at || null, next: move?.signName || '' },
    newMoon: A.SearchMoonPhase(0, at, 32)?.date || null, fullMoon: A.SearchMoonPhase(180, at, 32)?.date || null,
    back: bodies.filter((b) => b.retro).map((b) => ({ name: b.name, until: nextStation(A, b.name, at, 200)?.at || null })),
  };
}

/** The next few days, one line each, skipping the quiet ones. */
export function comingUp(A, day, { natal = null, days = 7, most = 4 } = {}) {
  const out = [], start = dayStart(day);
  for (let i = 1; i <= days && out.length < most; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const big = daySky(A, key, { natal: null, now: new Date(0), most: 3 }).sky.filter((x) => !/^(New|Full) Moon/.test(x.text)).find((x) => /eclipse|turns|Sun moves/.test(x.text) || (!/Moon moves/.test(x.text) && !out.some((o) => o.text === x.text) && !/^(New|Full) Moon/.test(x.text)));
    if (big) out.push({ day: key, text: big.text, a: big.a, b: big.b, verb: big.verb });
  }
  return out;
}
