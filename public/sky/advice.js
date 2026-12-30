// One short line of advice for each aspect in the journal. App voice: plain, warm, a little odd, never "I".
// Keyed by the planet doing the moving and the kind of angle: together (meets), easy (trine, sextile), hard (square, opposite).
const LINES = {
  Sun: { together: ['Stand where you can be seen.', 'Say the thing with your whole chest.'], easy: ['Take the compliment. All of it.', 'Ask while the light is on you.'], hard: ['Being right can wait until after lunch.', 'Not every spotlight needs you under it.'] },
  Moon: { together: ['Eat something before deciding you hate everyone.', 'The feeling is loud. Let it finish its sentence.'], easy: ['Call the one who gets it.', 'Soft pants, soft answers.'], hard: ['Do not text from the bathroom floor.', 'It might be a mood. Nap first.'] },
  Mercury: { together: ['Write it down before it wanders off.', 'One clear sentence beats seven clever ones.'], easy: ['Send the message. The words are behaving.', 'Ask the question. The answer is in a good mood.'], hard: ['Read it twice, send it once.', '“As per my last email” can stay in drafts.'] },
  Venus: { together: ['Buy the flowers. Or pick one.', 'Say what you like about them out loud.'], easy: ['Let someone be nice to you.', 'A small treat counts as a plan.'], hard: ['The cart can sit overnight.', 'Wanting and needing are wearing the same coat.'] },
  Mars: { together: ['Point all that at one thing.', 'Move your body before your mouth.'], easy: ['Start it. The momentum is free.', 'The stubborn jar lid is yours today.'], hard: ['Slam nothing. Stretch instead.', 'Pick one battle and give the rest a snack.'] },
  Jupiter: { together: ['Think bigger, then check the price.', 'Say yes to one roomy thing.'], easy: ['Ask for the larger slice.', 'Luck likes it when you show up.'], hard: ['Your eyes are bigger than your calendar.', 'Promise half of what you want to.'] },
  Saturn: { together: ['Do the boring part first. It knows.', 'One brick. Just lay the one.'], easy: ['Routine is carrying you. Let it.', 'Future you would love a little tidying.'], hard: ['The wall is real. So is the door beside it.', 'Slow is still moving.'] },
  Uranus: { together: ['Leave room for the plot twist.', 'Try it the weird way once.'], easy: ['Take the side street.', 'The odd idea has good bones.'], hard: ['Do not cut your own bangs.', 'Unplug it, then plug it back in. That goes for you too.'] },
  Neptune: { together: ['Daydream on purpose.', 'Note the dream before coffee eats it.'], easy: ['Make something with no point to it.', 'Follow the hunch a few steps.'], hard: ['Check the date, the address, the fine print.', 'Fog is not a sign. It is fog.'] },
  Pluto: { together: ['Clean out one deep drawer.', 'Tell yourself the true version.'], easy: ['Let the old thing go out with the recycling.', 'Dig. There is something useful down there.'], hard: ['Winning is not worth the whole evening.', 'Loosen the grip one finger at a time.'] },
};
const HARD = new Set(['squares', 'opposes']);
export const kindOf = (verb) => (verb === 'meets' ? 'together' : HARD.has(verb) ? 'hard' : 'easy');
/** x: { a: the mover, b: what it touches, verb }. used: a Set, so two aspects on a page never share a line. */
export function adviceFor(x, used = new Set()) {
  const list = LINES[x?.a]?.[kindOf(x.verb)];
  if (!list) return '';
  const start = String(x.b).length % list.length;
  const line = [...list.slice(start), ...list.slice(0, start)].find((l) => !used.has(l)) || list[start];
  used.add(line);
  return line;
}
