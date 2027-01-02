// The day's weather, read from the planets: what it may feel like, what may happen, and how to meet it.
// One forecast for everyone, and one from a birth chart. Pure: the same day always reads the same.
import { ASPECT_DEFS, SIGNS, signIndex, bodyLongitude, skySnapshot, findAspects } from './ephemeris.js?v=2';
import { chartFor, transits } from './natal.js?v=5';
import { dayStart } from './day.js?v=152';
import { STORY, tone } from './today.js?v=150';

const ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const SLOW = new Set(['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);
const GLYPH = { meets: 'in conjunction with', 'is sextile': 'helping', trines: 'flowing with', squares: 'clashing with', opposes: 'facing off with' };

// Each pair: the easy day, how to use it, the hard day, how to meet it
const PAIRS = {
  'Sun-Moon': ['What you want and what you feel agree. Things feel simpler than usual.', 'Make the call you’ve been putting off.', 'Head and heart want different things, so you may feel restless or misread.', 'Name both wants before choosing. Neither has to win today.'],
  'Sun-Mercury': ['Thinking is clear and words come out sounding like you.', 'Say it, pitch it, write it down.', 'You may take a comment personally, or talk past someone.', 'Ask what they meant before answering what you heard.'],
  'Sun-Venus': ['Warm and sociable. People are easier to like.', 'Reach out, make something pretty, accept the invitation.', 'Wanting to be liked can pull you off what you actually want.', 'Be kind without bargaining for approval.'],
  'Sun-Mars': ['Plenty of fire. Starting things feels good.', 'Put it into the job that has been waiting.', 'Short fuses all round. Small things can flare.', 'Move your body first, then answer. Let the small ones go.'],
  'Sun-Jupiter': ['Upbeat and roomy. Luck likes a try today.', 'Ask for more than you usually would.', 'Easy to overpromise or overspend.', 'Say “let me check” before you say yes.'],
  'Sun-Saturn': ['Steady and serious. Effort sticks.', 'Do the grown-up task. It will stay done.', 'It can feel like pushing uphill, with someone grading you.', 'Do one solid thing and call that enough.'],
  'Sun-Uranus': ['Fresh air. A surprise may suit you.', 'Try the new way, take the other road.', 'Plans jump the rails and patience is thin.', 'Leave slack in the day. Don’t quit anything in a huff.'],
  'Sun-Neptune': ['Soft, creative, a bit dreamy.', 'Make art, rest, be generous.', 'Foggy. Motives and details are hard to pin down.', 'Check the facts and don’t sign on a feeling.'],
  'Sun-Pluto': ['Quiet strength. You can get to the bottom of something.', 'Tackle what you have been avoiding.', 'Power struggles and intensity, at work or at home.', 'Don’t force it. Step out of contests you don’t need to win.'],
  'Moon-Mercury': ['Feelings are easy to put into words.', 'Have the talk, or journal it.', 'Nerves and chatter. You may argue from a mood.', 'Sleep on the message. Eat something first.'],
  'Moon-Venus': ['Cozy and affectionate.', 'Feed people, see friends, make home nice.', 'Tender and a bit needy. Comfort spending is tempting.', 'Ask for reassurance out loud instead of testing for it.'],
  'Moon-Mars': ['Lively feelings and quick courage.', 'Act on the gut call for small things.', 'Touchy. Irritation arrives before the reason does.', 'Walk it off. Don’t start the argument at bedtime.'],
  'Moon-Jupiter': ['Big-hearted and hopeful.', 'Share the good news, help someone.', 'Feelings run large, and so do portions.', 'Enjoy it, but pick a stopping point.'],
  'Moon-Saturn': ['Calm and practical. You can hold a feeling without spilling it.', 'Sort, plan, keep a promise to yourself.', 'Heavy or lonely for a few hours.', 'It passes. Do something small and ordinary, and text one person.'],
  'Moon-Uranus': ['Curious and light on your feet.', 'Change the routine, say yes to the odd plan.', 'Jumpy and unpredictable, you and everyone else.', 'Give yourself space before reacting.'],
  'Moon-Neptune': ['Intuitive and tender. Dreams may stick.', 'Listen to music, draw a card, rest.', 'You may soak up other people’s moods.', 'Ask whether the feeling is yours. Get some quiet.'],
  'Moon-Pluto': ['Deep feeling that can clear something out.', 'Have the honest talk, or cry it out.', 'Old stuff surfaces. Reactions are bigger than the moment.', 'Notice what it reminds you of before you act on it.'],
  'Mercury-Venus': ['Kind words and good taste.', 'Send the compliment, smooth things over.', 'Saying the pleasant thing instead of the true one.', 'Be gentle and still be clear.'],
  'Mercury-Mars': ['Quick, sharp, decisive talk.', 'Debate, negotiate, send it.', 'Snappy replies and crossed words. Drive carefully.', 'Draft it, wait ten minutes, cut the sting.'],
  'Mercury-Jupiter': ['Big ideas that hang together.', 'Teach, learn, plan the trip.', 'Exaggeration and missed details.', 'Read the small print and check the numbers.'],
  'Mercury-Saturn': ['Focused and exact.', 'Paperwork, study, hard conversations with a plan.', 'Slow replies and a gloomy inner voice.', 'One item at a time. A “no” today may be “not yet”.'],
  'Mercury-Uranus': ['Flashes of insight and surprising news.', 'Brainstorm and keep a note handy.', 'Scattered minds and glitchy tech.', 'Save your work. Don’t decide mid-buzz.'],
  'Mercury-Neptune': ['Poetic and imaginative.', 'Write, sing, daydream on purpose.', 'Mix-ups, vague answers, lost keys.', 'Repeat the plan back and put it in writing.'],
  'Mercury-Pluto': ['Nothing gets past you. Good for digging.', 'Research it, or ask the real question.', 'Obsessive loops and loaded words.', 'Close the tab. Don’t cross-examine people.'],
  'Venus-Mars': ['Spark and attraction. Creative energy is high.', 'Flirt, make, dance.', 'Want and irritation get tangled, especially with a partner.', 'Say what you want plainly instead of picking a fight.'],
  'Venus-Jupiter': ['Generous, pleasant, lucky with people.', 'Celebrate, give, ask a favor.', 'Too much of a good thing.', 'Treat yourself once, not six times.'],
  'Venus-Saturn': ['Loyal and grounded affection.', 'Commit, budget, show up.', 'Feeling unwanted or short on fun.', 'Don’t read distance as rejection. Keep your word anyway.'],
  'Venus-Uranus': ['Delightful surprises in love and taste.', 'Try a new place, a new look.', 'Restless hearts and impulse buys.', 'Wait a day before the big change.'],
  'Venus-Neptune': ['Romantic and artful.', 'Make beauty, forgive something.', 'Rose-tinted. Easy to idealize or be sweet-talked.', 'Enjoy the feeling, and hold the money.'],
  'Venus-Pluto': ['Magnetic and honest closeness.', 'Say the deep thing to someone safe.', 'Jealousy or wanting to control how things go.', 'Loosen your grip. Curiosity beats checking up.'],
  'Mars-Jupiter': ['Bold and athletic. Momentum is real.', 'Start big things, compete kindly.', 'Reckless confidence.', 'Slow down on the road and on the dare.'],
  'Mars-Saturn': ['Disciplined drive. Hard jobs give way.', 'Build, repair, train.', 'Gas and brake at once. Frustration and blockages.', 'Don’t force the jar. Come back with a better tool.'],
  'Mars-Uranus': ['Electric courage.', 'Break a stale habit.', 'Sudden tempers and accidents waiting.', 'Take care with sharp things, cars and ultimatums.'],
  'Mars-Neptune': ['Inspired action.', 'Swim, make, serve a cause.', 'Low or misdirected energy, and murky anger.', 'Rest, and don’t confront anyone on a hunch.'],
  'Mars-Pluto': ['Enormous stamina.', 'Point it at one worthy thing.', 'Force meets force. Tempers can turn ugly.', 'Leave the standoff. Burn it off with hard exercise.'],
  'Jupiter-Saturn': ['Hopes meet a workable plan.', 'Lay one real foundation.', 'Torn between going for it and playing it safe.', 'Grow in one place and hold the rest.'],
  'Jupiter-Uranus': ['Breakthroughs and lucky breaks.', 'Say yes to the unexpected door.', 'Itching to blow things up for freedom’s sake.', 'Explore first, leap later.'],
  'Jupiter-Neptune': ['Faith and imagination run high.', 'Dream, give, pray.', 'Wishful thinking.', 'Look for the proof before you believe the promise.'],
  'Jupiter-Pluto': ['Ambition with real weight behind it.', 'Aim high and be decent about it.', 'Overreach and big egos.', 'Ask who it costs.'],
  'Saturn-Uranus': ['Old and new find a way to work together.', 'Update one system.', 'Rules against freedom. Tension in the news and at home.', 'Change what you can without breaking what holds you.'],
  'Saturn-Neptune': ['A dream can be given a shape.', 'Turn the idea into a schedule.', 'Doubt, fatigue, lost direction.', 'Keep the basics: sleep, food, one task.'],
  'Saturn-Pluto': ['Endurance. Serious work gets done.', 'Finish what matters.', 'Pressure from above and below.', 'Carry only your share. Ask for help.'],
  'Uranus-Neptune': ['New ideas about what is possible.', 'Stay open and curious.', 'A shared sense of unsteadiness.', 'Stick close to people and facts you trust.'],
  'Uranus-Pluto': ['Change that was overdue gets moving.', 'Join in where you can help.', 'Upheaval in the wider world.', 'Look after your own corner and your neighbors.'],
  'Neptune-Pluto': ['A slow, deep shift in what people believe.', 'Notice what you’ve outgrown.', 'Collective confusion about power.', 'Think for yourself, kindly.'],
  // a planet meeting the place it held when you were born
  'Sun-Sun': ['You feel like yourself.', 'Set a wish for the season ahead.', 'Your sense of who you are gets tested.', 'You don’t have to prove it today.'],
  'Moon-Moon': ['Emotionally at home.', 'Do what comforts you.', 'Out of step with your own needs.', 'Stop and ask what you’d want if nobody needed anything.'],
  'Mercury-Mercury': ['Your mind works the way it likes to.', 'Do the thinking work.', 'You may second-guess yourself.', 'Write it down and look tomorrow.'],
  'Venus-Venus': ['Easy to enjoy what you love.', 'Make a date with it.', 'Unsure what you even like today.', 'Skip big purchases.'],
  'Mars-Mars': ['Your drive is back online.', 'Begin.', 'Frustrated with your own pace.', 'Sweat first, decide second.'],
  'Jupiter-Jupiter': ['A growing spell opens.', 'Take the chance to learn or travel.', 'Restless for more.', 'Trim before you add.'],
  'Saturn-Saturn': ['What you’ve built is holding.', 'Commit to the next step.', 'A reckoning with responsibilities.', 'Be honest about what’s yours to keep.'],
  'Uranus-Uranus': ['Freedom comes easier.', 'Do one thing your way.', 'An itch to upend your life.', 'Test the change small.'],
  'Neptune-Neptune': ['Imagination and meaning are close.', 'Give it quiet time.', 'Disillusion, or drifting.', 'Return to what’s real and nearby.'],
  'Pluto-Pluto': ['You can reshape something deep.', 'Let the old version go.', 'Control feels like it’s slipping.', 'Change what you can, and get support.'],
};

export const pairKey = (a, b) => (ORDER.indexOf(a) <= ORDER.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);
export const SKIES = ['Clear skies', 'Mostly sunny', 'Changeable', 'Choppy', 'Stormy'];
// Where each word starts, set from two years of days so only about one in ten is stormy, and one in ten clear
const CUTS = { sky: [1.8, 0.95, -0.1, -0.8], you: [3.9, 2.3, 0.1, -1.4] };
const the = (n) => (n === 'Sun' || n === 'Moon' ? `the ${n}` : n);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function item(t, turn, i) {
  const words = PAIRS[pairKey(t.a, t.b)];
  if (!words) return null;
  const rough = tone(t) < 0;
  const scenes = STORY[t.a][rough ? 0 : 1];
  return {
    title: cap(`${the(t.a)} ${GLYPH[t.verb]} ${t.your ? `your ${t.b}` : the(t.b)}`),
    exact: `${cap(the(t.a))} ${t.verb} ${t.your ? `your ${t.b}` : the(t.b)} (${ASPECT_DEFS.find((d) => d.verb === t.verb).angle}°)`,
    rough, weather: words[rough ? 2 : 0], handle: words[rough ? 3 : 1],
    example: scenes[(turn + i) % scenes.length], size: t.size, touch: t,
  };
}

const SEASON = { Aries: 'push and start things', Taurus: 'slow down and hold on', Gemini: 'talk and look around', Cancer: 'stay close to home', Leo: 'be seen', Virgo: 'sort and fix', Libra: 'make peace and pair up', Scorpio: 'dig deep', Sagittarius: 'roam and aim higher', Capricorn: 'build and get serious', Aquarius: 'do it differently, with your people', Pisces: 'drift, feel and imagine' };
const RETRO = { Mercury: 'Expect crossed messages and second drafts. Reread before you send.', Venus: 'Old attachments and old tastes may come back around.', Mars: 'Drive can stall or turn inward. Finish things before starting more.' };

/** What one of the coming events may be like to live through. */
export function toExpect(e) {
  if (e.a && e.b) { const words = PAIRS[pairKey(e.a, e.b)]; if (words) return words[tone(e) < 0 ? 2 : 0]; }
  if (/eclipse/i.test(e.text)) return 'Things can turn quickly. Keep plans loose and hold big decisions.';
  let m = /^(\w+) turns retrograde/.exec(e.text);
  if (m) return RETRO[m[1]] || 'A slower stretch for what this planet covers. Revisit before you push on.';
  if (/^First quarter/.test(e.text)) return 'Friction with what you started. Push a little.';
  if (/^Last quarter/.test(e.text)) return 'A wind-down. Finish, trim and let something go.';
  if (/turns direct/.test(e.text)) return 'What has been stuck starts to move again.';
  m = /moves into (\w+)/.exec(e.text);
  return m && SEASON[m[1]] ? `The mood leans toward wanting to ${SEASON[m[1]]}.` : '';
}

/** One forecast from a list of aspects, the loudest first. */
export function forecast(touches, turn, cuts = CUTS.sky) {
  const sorted = [...touches].sort((x, y) => y.size - x.size);
  const items = sorted.map((t, i) => item(t, turn, i)).filter(Boolean);
  const score = sorted.reduce((n, t) => n + tone(t) * t.size, 0);
  const at = cuts.findIndex((c) => score > c);
  return { score, sky: items.length ? SKIES[at < 0 ? 4 : at] : 'Quiet', items };
}

const DAY = 864e5;
const shortDay = (d, from) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() === from.getFullYear() ? {} : { year: 'numeric' }) });

/** When one angle comes in, is closest and lets go, found by walking the real positions each way
 *  from `from` for as long as it stays within reach. `fixed` is a birth position, which never moves. */
export function timing(A, { a, b, verb, reach, fixed = null }, from) {
  const angle = ASPECT_DEFS.find((d) => d.verb === verb).angle;
  const moving = fixed == null ? [a, b] : [a];
  const step = moving.includes('Moon') ? DAY / 24 : moving.some((n) => ['Sun', 'Mercury', 'Venus', 'Mars'].includes(n)) ? DAY / 2 : DAY * 3;
  const off = (ms) => {
    const date = new Date(ms), apart = Math.abs(((bodyLongitude(A, a, date) - (fixed ?? bodyLongitude(A, b, date))) % 360 + 540) % 360 - 180);
    return Math.abs(apart - angle);
  };
  const now = from.getTime();
  let best = now, low = off(now);
  const edge = (dir) => {
    for (let i = 1; i <= 500; i++) {
      const ms = now + dir * i * step, o = off(ms);
      if (o > reach) return new Date(ms);
      if (o < low) { low = o; best = ms; }
    }
    return null; // longer than we look
  };
  const start = edge(-1), end = edge(1);
  return { start, end, peak: new Date(best), exact: low < 0.5 };
}

/** The same, in a line: where it is in its life and the dates that matter. */
export function timingLine({ start, end, peak, exact }, from) {
  const on = (d) => shortDay(d, from), same = peak.toDateString() === from.toDateString();
  const head = same ? (exact ? 'At its peak' : 'As close as it gets') : peak > from
    ? `Building${start ? ` since ${on(start)}` : ''} · ${exact ? 'peaks' : 'closest'} ${on(peak)}`
    : `${exact ? 'Peaked' : 'Was closest'} ${on(peak)} · fading`;
  return `${head} · ${end ? `gone after ${on(end)}` : 'around for a long while yet'}`;
}

/** The signs an aspect is happening in, and what each side may lean toward there. */
export function signsLine({ a, b, verb, your, fixed = null }, bodies) {
  const at = (lon) => SIGNS[signIndex(lon)], now = (name) => at(bodies.find((x) => x.name === name).lon);
  const first = now(a), second = fixed == null ? now(b) : at(fixed);
  const who = (name) => (name === 'Sun' || name === 'Moon' ? `the ${name}` : name), other = your ? `your ${b}` : who(b);
  const head = `${who(a).replace(/^t/, 'T')} in ${first.name} ${verb} ${other} in ${second.name}.`;
  if (first === second) return `${head} Both may lean toward ${first.theme}.`;
  return `${head} ${who(a).replace(/^t/, 'T')} may lean toward ${first.theme}; ${other}, toward ${second.theme}.`;
}

/** The angles in play at noon on a day: everyone's, and against a birth chart when there is one. */
function touchesOn(A, day, natal) {
  const start = dayStart(day), noon = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);
  const turn = Math.round(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) / 864e5);
  const bodies = skySnapshot(A, noon, { includeOuter: true }).bodies.filter((b) => ORDER.includes(b.name));

  const shared = [];
  for (const t of findAspects(bodies, null, 5)) {
    const fast = t.a === 'Moon' || t.b === 'Moon', reach = fast ? 5 : 2.5;
    if (t.orb > reach) continue;
    const [a, b] = t.b === 'Moon' ? [t.b, t.a] : [t.a, t.b];
    // the slow pairs sit for months, so they speak softly
    shared.push({ a, b, verb: t.verb, your: false, reach, size: (1 - t.orb / reach) * (SLOW.has(a) && SLOW.has(b) ? 0.2 : fast ? 0.9 : 1) });
  }

  let chart = null;
  if (natal) { try { chart = chartFor(A, natal); } catch { chart = null; } }
  const own = [];
  if (chart) for (const t of transits(bodies, chart, 4)) {
    const reach = t.now === 'Moon' ? 4 : 2;
    if (t.off > reach || !ORDER.includes(t.then)) continue;
    own.push({ a: t.now, b: t.then, verb: t.verb, your: true, reach, fixed: chart.bodies.find((x) => x.name === t.then).lon, size: (1 - t.off / reach) * (SLOW.has(t.now) && SLOW.has(t.then) ? 0.35 : 1.5) });
  }
  return { noon, turn, bodies, shared, own, chart };
}

/** day: 'YYYY-MM-DD'. natal: a saved birth record, or null. you is null without one. */
export function dayWeather(A, day, { natal = null } = {}) {
  const { noon, turn, bodies, shared, own, chart } = touchesOn(A, day, natal);
  const dated = (report) => {
    for (const it of report.items) {
      it.when = timingLine(timing(A, it.touch, noon), noon);
      it.signs = signsLine(it.touch, bodies);
    }
    return report;
  };
  return { everyone: dated(forecast(shared, turn)), you: chart ? dated(forecast(own, turn, CUTS.you)) : null };
}

/** The days ahead with something peaking, one line each: { day, title, weather }. From the chart when there is one.
 *  The Moon is left out: it touches something most days. */
export function ahead(A, days, { natal = null } = {}) {
  const dayAfter = (d, n) => { const [y, m, x] = d.split('-').map(Number), t = new Date(y, m - 1, x + n, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const walk = [dayAfter(days[0], -1), ...days, dayAfter(days.at(-1), 1)].map((day) => {
    const { turn, own, shared, chart } = touchesOn(A, day, natal);
    const list = (chart ? own : shared).filter((t) => t.a !== 'Moon' && t.b !== 'Moon');
    return { day, turn, mine: Boolean(chart), by: new Map(list.map((t) => [`${t.a} ${t.verb} ${t.b}`, t])) };
  });
  const out = [];
  for (let i = 1; i < walk.length - 1; i++) {
    const peaking = [...walk[i].by].filter(([k, t]) => t.size >= 0.25 && t.size >= (walk[i - 1].by.get(k)?.size ?? 0) && t.size > (walk[i + 1].by.get(k)?.size ?? 0))
      .map(([, t]) => t).sort((x, y) => y.size - x.size);
    const line = peaking.length ? forecast([peaking[0]], walk[i].turn, walk[i].mine ? CUTS.you : CUTS.sky).items[0] : null;
    if (line) out.push({ day: walk[i].day, title: line.title, weather: line.weather });
  }
  return out;
}
