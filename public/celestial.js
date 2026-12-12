// Celestial playtest. Face order and spare faces remain provisional.
(() => {
  const face = (label, meaning, group, glyph = label) => ({
    label, meaning, grp: group, glyph, key: label.toLowerCase().replaceAll(' ', '-')
  });
  const blank = () => ({label: 'Blank', key: null, meaning: '', glyph: ''});
  const sign = (name, meaning) => face(name, meaning, 'sign');
  const planet = (name, meaning) => face(name, meaning, 'planet');
  const phase = (name, meaning) => face(name, meaning, 'phase');
  const die = (name, faces) => ({name, kind: 'celestial', faces});
  const elemental = (name, signs) => die(name, [...signs, ...signs]);
  const houseNames = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const houseMeanings = [
    'Identity and how you meet the world', 'Resources, values and what sustains you',
    'Communication, learning and everyday connections', 'Home, roots and belonging',
    'Creativity, pleasure and personal expression', 'Daily care, work and routines',
    'Partnerships, agreements and relating', 'Shared resources, intimacy and transformation',
    'Exploration, belief and wider understanding', 'Vocation, responsibility and public life',
    'Friendship, community and shared hopes', 'Solitude, dreams and what is hidden'
  ];
  const houses = houseNames.map((n, i) => face('House ' + n, houseMeanings[i], 'house', n));
  const dice = [
    elemental('Fire zodiac', [sign('Aries', 'Initiative and direct action'), sign('Leo', 'Warmth and creative confidence'), sign('Sagittarius', 'Exploration and possibility')]),
    elemental('Earth zodiac', [sign('Taurus', 'Steadiness and sensory care'), sign('Virgo', 'Discernment and practical attention'), sign('Capricorn', 'Structure and patient commitment')]),
    elemental('Air zodiac', [sign('Gemini', 'Curiosity and exchanging ideas'), sign('Libra', 'Reciprocity and finding balance'), sign('Aquarius', 'Originality and collective perspective')]),
    elemental('Water zodiac', [sign('Cancer', 'Care and emotional belonging'), sign('Scorpio', 'Depth and honest transformation'), sign('Pisces', 'Imagination and compassion')]),
    die('Personal bodies', [planet('Sun', 'Vitality and personal expression'), planet('Mercury', 'Thought and communication'), planet('Venus', 'Connection, pleasure and values'), planet('Gaia', 'Embodiment and grounding'), planet('Mars', 'Action, desire and assertion'), blank()]),
    die('Outer planets', [planet('Jupiter', 'Expansion and opportunity'), planet('Saturn', 'Boundaries and responsibility'), planet('Uranus', 'Change and experimentation'), planet('Neptune', 'Dreams, intuition and blurred boundaries'), planet('Pluto', 'Deep change and renewal'), blank()]),
    die('Building moon', [phase('New Moon', 'Pause and seed an intention'), phase('Waxing Crescent', 'Nurture an emerging possibility'), phase('First Quarter', 'Meet a challenge and take action'), phase('Waxing Gibbous', 'Refine what is developing'), phase('Solar Eclipse', 'Reflect on a change in direction'), blank()]),
    die('Releasing moon', [phase('Full Moon', 'Notice what has become visible'), phase('Waning Gibbous', 'Integrate and share what you have learned'), phase('Last Quarter', 'Reassess and release what has run its course'), phase('Waning Crescent', 'Rest and make room'), phase('Lunar Eclipse', 'Reflect on emotional revelation and release'), blank()]),
    die('Houses I–VI', houses.slice(0, 6)),
    die('Houses VII–XII', houses.slice(6))
  ];
  const describe = rows => rows.map(r => r.face.label + ' — ' + r.face.meaning.toLowerCase()).join('. ');
  function sections(story) {
    const {res, groups, alone} = story;
    const result = [];
    function add(id, title, rows, guide) {
      if (!rows.length) return;
      result.push({id, title, dice: rows.map(r => r.face.label).join(' + '), plain: describe(rows), guide});
    }
    add('center', 'At the center', res.filter(r => r.zone.key === 'circle' && !r.outside), 'Start with this central theme, then look for nearby planets, signs, houses and phases.');
    if (groups.length) {
      result.push({id: 'groups', title: 'Connected messages', dice: groups.map(g => g.map(r => r.face.label).join(' + ')).join(' · '), plain: groups.map(describe).join('\n'), guide: 'Within each group, read a planet as what is active, a sign as how it is expressed, a house as where it applies, and a phase as its stage. A group can speak with any combination of these.'});
    }
    const field = res.filter(r => !r.outside && r.zone.key !== 'circle');
    add('north', 'North Node · Becoming', field.filter(r => r.zone.row === 'Upper'), 'Explore what these influences could help you develop or grow toward.');
    add('south', 'South Node · Foundations', field.filter(r => r.zone.row === 'Lower'), 'Explore familiar strengths, inherited experience and habits these influences bring into view.');
    add('east', 'Ascendant · Self-expression', field.filter(r => r.zone.col === 0), 'Read these influences through identity, emergence and how you express yourself.');
    add('west', 'Descendant · Encounters', field.filter(r => r.zone.col === 2), 'Read these influences through relationships, encounters and what you meet through others.');
    add('apart', 'Standing apart', alone.filter(r => !r.outside && r.zone.key !== 'circle'), 'Consider these as independent influences. Let proximity guide which connections you explore.');
    add('outside', 'Outside the box', res.filter(r => r.outside), 'Consider these influences as peripheral, beyond your control or seeking more room.');
    add('stacked', 'Stacked', res.filter(r => r.stacked), 'Explore how the visible influence may be supported or complicated by another underneath.');
    add('tilted', 'Not lying flat', res.filter(r => r.tilted && !r.stacked), 'The listed face is the uppermost face. Look at the other visible faces as you test how to read a tilted die.');
    if (!result.length) result.push({id: 'empty', title: 'An open field', dice: '', plain: '', guide: 'Only blank faces landed. Cast again to explore a new combination.'});
    return result;
  }
  function reading(story, parts) {
    const focus = story.groups[0] || story.res.filter(r => r.zone.key === 'circle') || [];
    const rows = focus.length ? focus : story.res.slice(0, 3);
    return {
      summary: rows.length ? 'Begin with ' + rows.map(r => r.face.label).join(' + ') + '. Read what is active, how it is expressed, where it applies and which stage it is moving through. Use the compass to explore growth, foundations, self-expression and relationships.' : 'This cast leaves an open field. Cast again when you are ready.',
      sections: Object.fromEntries(parts.map(s => [s.id, s.guide + (s.plain ? '\n\n' + s.plain : '')])),
      marks: (story.targets || []).map(g => g.map(r => r.face.glyph).join(' + '))
    };
  }
  function paintFace(g, f) {
    if (!f.key) return;
    const colors = {sign: '#584f83', planet: '#40577f', phase: '#70507f', house: '#4b6471'};
    g.fillStyle = colors[f.grp];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = f.grp === 'house' ? '600 112px Georgia' : '600 48px Figtree, sans-serif';
    const words = f.glyph.split(' ');
    const lines = words.length > 1 ? words : [f.glyph];
    const size = f.grp === 'house' ? 112 : Math.min(48, 196 / Math.max(...lines.map(l => g.measureText(l).width)) * 48);
    g.font = '600 ' + size + 'px ' + (f.grp === 'house' ? 'Georgia' : 'Figtree, sans-serif');
    lines.forEach((line, i) => g.fillText(line, 128, 128 + (i - (lines.length - 1) / 2) * size * 1.1));
  }
  function paintFloor(g, w, h) {
    g.strokeStyle = '#eee3ce';
    g.fillStyle = '#eee3ce';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w / 2, h / 2, h * .19, 0, Math.PI * 2);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = Math.round(h * .038) + 'px Georgia';
    g.fillText('NORTH NODE', w / 2, h * .075);
    g.fillText('SOUTH NODE', w / 2, h * .925);
    g.save();g.translate(w * .055, h / 2);g.rotate(-Math.PI / 2);g.fillText('ASCENDANT', 0, 0);g.restore();
    g.save();g.translate(w * .945, h / 2);g.rotate(Math.PI / 2);g.fillText('DESCENDANT', 0, 0);g.restore();
    g.font = Math.round(h * .033) + 'px Georgia';
    g.fillText('CELESTIAL', w / 2, h / 2);
  }
  window.MMTC_CELESTIAL = {dice, sections, reading, paintFace, paintFloor};
})();
