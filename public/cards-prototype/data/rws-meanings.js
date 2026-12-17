/**
 * Traditional Rider-Waite-Smith (1909/1910) 78-Card Tarot Guidebook.
 * Grounded in Arthur Edward Waite's public-domain *The Pictorial Key to the Tarot* (1910)
 * and Pamela Colman Smith's original 1909 deck symbolism.
 *
 * Structured by canonical card ID so any RWS-compatible deck inherits these traditional
 * definitions automatically while custom indie creator decks can override individual cards
 * via their manifest in future milestones.
 */

export const RWS_MEANINGS = {
  // ==================== MAJOR ARCANA (0 - XXI) ====================
  'major-00-fool': {
    element: 'Air',
    archetype: 'The Seeker of Beginnings',
    keywordsUp: ['Beginnings', 'Leap of faith', 'Innocence', 'Spontaneity'],
    keywordsRev: ['Recklessness', 'Hesitation', 'Folly', 'Holding back'],
    upright:
      'A threshold of pure possibility opens before you. Waite describes the Fool as the spirit in search of experience—stepping forward with trust, curiosity, and unburdened wonder before every detail is mapped out.',
    reversed:
      'Impulse without foresight or fear of taking the first step is clouding your momentum. Pause to distinguish genuine intuition from avoidance or careless haste.',
    imagery:
      'A bright youth pauses at a sunlit cliff edge holding a white rose of purity, a small pack slung over one shoulder while a loyal white dog bounds at his heels.',
    advice: 'Meet the unfamiliar with open eyes and a light pack, trusting that the path reveals itself as you walk.',
  },
  'major-01-magician': {
    element: 'Air',
    archetype: 'The Channel of Will',
    keywordsUp: ['Manifestation', 'Skill', 'Resourcefulness', 'Focused will'],
    keywordsRev: ['Scattered energy', 'Illusion', 'Untapped skill', 'Self-doubt'],
    upright:
      'Every tool required for your aim already lies upon your table. Traditional Waite-Smith lore places the Magician between heaven and earth—drawing inspiration downward and shaping it into tangible reality through focused skill.',
    reversed:
      'Your power is present yet diffused through hesitation, over-complication, or mixed motives. Strip away performance and redirect your craft toward one clear intention.',
    imagery:
      'Beneath the lemniscate of eternity, the Magician raises a white wand skyward while pointing earthward, with Cup, Pentacle, Sword, and Wand arrayed across his altar amid roses and lilies.',
    advice: 'Act deliberately with what is already in your hands rather than waiting for ideal conditions.',
  },
  'major-02-high-priestess': {
    element: 'Water',
    archetype: 'Keeper of the Veil',
    keywordsUp: ['Intuition', 'Inner knowing', 'Mystery', 'Stillness'],
    keywordsRev: ['Ignored intuition', 'Surface noise', 'Hidden motives', 'Restlessness'],
    upright:
      'Truth is speaking beneath the surface rather than in loud announcements. The High Priestess counsels patient receptivity, quiet observation, and trust in subtle perception before forcing an answer.',
    reversed:
      'Second-guessing your inner voice or chasing external validation is obscuring what you already sense. Step back from noise and let unspoken facts surface naturally.',
    imagery:
      'Seated between the dark pillar Boaz and white pillar Jachin, she holds the scroll TORA half-concealed before a veil patterned with pomegranates and palms, a crescent moon resting at her feet.',
    advice: 'Listen twice as deeply as you speak; what is unhurried will soon become unmistakable.',
  },
  'major-03-empress': {
    element: 'Earth',
    archetype: 'Living Abundance',
    keywordsUp: ['Abundance', 'Creativity', 'Nurturing', 'Sensory richness'],
    keywordsRev: ['Creative block', 'Over-giving', 'Neglecting self', 'Stagnation'],
    upright:
      'Fertile growth, beauty, and material ease surround this moment. In the Rider-Waite-Smith tradition, the Empress embodies nature in full bloom—calling you to nourish what you love and receive generosity without guilt.',
    reversed:
      'Pouring care outward while leaving your own roots dry has dimmed your creative flow. Return to bodily rest, simple pleasures, and patient tending.',
    imagery:
      'Crowned with twelve stars beside a ripe wheat field and flowing stream, she reclines on lush cushions beside a heart-shaped shield bearing the glyph of Venus.',
    advice: 'Tend what you want to grow with warmth and patience, and let abundance take organic shape.',
  },
  'major-04-emperor': {
    element: 'Fire',
    archetype: 'Steadfast Authority',
    keywordsUp: ['Structure', 'Authority', 'Stability', 'Protection'],
    keywordsRev: ['Rigidity', 'Control struggles', 'Lack of structure', 'Stubbornness'],
    upright:
      'Order, clear boundaries, and steady leadership bring lasting security here. Waite links the Emperor with realized mastery over the material realm—building durable foundations through discipline and clear judgment.',
    reversed:
      'Either excessive rigidity is choking flexibility, or missing boundaries are eroding confidence. Replace force with calm, consistent structure.',
    imagery:
      'Armored beneath crimson robes on a stone throne carved with four ram heads, he holds the ankh of life and an orb of dominion before barren, enduring mountain peaks.',
    advice: 'Establish clear ground rules, honor your commitments, and lead with steady resolve.',
  },
  'major-05-hierophant': {
    element: 'Earth',
    archetype: 'Keeper of Tradition',
    keywordsUp: ['Tradition', 'Mentorship', 'Shared values', 'Lineage'],
    keywordsRev: ['Unconventional path', 'Questioning dogma', 'Personal creed', 'Friction with norms'],
    upright:
      'Time-tested wisdom, study, or trusted counsel illuminates the way forward. Traditionally the Hierophant represents sacred lineage, ethical grounding, and learning within an established craft or community.',
    reversed:
      'An inherited rule or expectation no longer fits who you are becoming. Honor the core principle while giving yourself permission to adapt the form.',
    imagery:
      'Enthroned between grey stone pillars, the teacher raises two fingers in blessing as crossed keys rest at his feet before two attentive acolytes.',
    advice: 'Seek wise counsel or deeper study, keeping what rings true and releasing hollow convention.',
  },
  'major-06-lovers': {
    element: 'Air',
    archetype: 'Heartfelt Alignment',
    keywordsUp: ['Union', 'Values choice', 'Harmony', 'Devotion'],
    keywordsRev: ['Misalignment', 'Indecision', 'Divided heart', 'Disharmony'],
    upright:
      'A meaningful bond or defining choice asks for wholehearted alignment. In the Rider-Waite-Smith deck, the Lovers signifies both deep mutual attraction and the conscious decision to choose what truly honors your values.',
    reversed:
      'Hesitation between competing desires or acting against your own convictions is creating tension. Clarify what you genuinely stand for before committing.',
    imagery:
      'Beneath the radiant angel Raphael and blazing sun, two figures stand openly in a verdant garden flanked by the Tree of Knowledge and the Tree of Life.',
    advice: 'Choose from sincerity rather than obligation; wholehearted alignment dissolves half-measures.',
  },
  'major-07-chariot': {
    element: 'Water',
    archetype: 'Directed Victory',
    keywordsUp: ['Momentum', 'Willpower', 'Triumph', 'Self-mastery'],
    keywordsRev: ['Cross-purposes', 'Loss of traction', 'Forcing pace', 'Drift'],
    upright:
      'Decisive progress comes from harnessing opposing forces toward a single destination. Waite notes that the Charioteer guides his sphinxes not with reins, but through unwavering poise and inner command.',
    reversed:
      'Pulling in two directions at once—or pushing harder without steering—is draining your drive. Re-center your aim before accelerating.',
    imagery:
      'Crowned beneath a starry canopy, an armored driver stands tall in a stone chariot drawn by contrasting black and white sphinxes outside a walled city.',
    advice: 'Hold your focus steady, align conflicting impulses, and move forward with calm determination.',
  },
  'major-08-strength': {
    element: 'Fire',
    archetype: 'Gentle Courage',
    keywordsUp: ['Inner fortitude', 'Compassion', 'Patience', 'Quiet mastery'],
    keywordsRev: ['Self-doubt', 'Raw nerves', 'Impatience', 'Depleted stamina'],
    upright:
      'True power here is soft-spoken, patient, and deeply compassionate. Placing Strength at VIII, Waite emphasizes spiritual courage—taming fierce instinct not through force, but through steady presence and grace.',
    reversed:
      'Fatigue or harsh self-criticism has made your confidence feel fragile. Meet your own fears with the same gentleness you would offer a friend.',
    imagery:
      'Garlanded with flowers beneath the infinity symbol, a serene figure gently closes the jaws of a golden lion on an open sunlit plain.',
    advice: 'Lead with warmth and steady patience; calm persistence will accomplish what force cannot.',
  },
  'major-09-hermit': {
    element: 'Earth',
    archetype: 'The Inner Lantern',
    keywordsUp: ['Solitude', 'Introspection', 'Wisdom', 'Inner guidance'],
    keywordsRev: ['Isolation', 'Avoiding quiet', 'Over-withdrawal', 'Restless mind'],
    upright:
      'Stepping back from the crowd reveals clarity you could not hear in motion. The Hermit holds his lantern to light just the next step—reminding you that wisdom matures in unhurried solitude.',
    reversed:
      'Solitude has tipped either into lonely withdrawal or into frantic busyness that avoids quiet reflection. Rebalance inner stillness with warm human connection.',
    imagery:
      'Cloaked in grey atop a snow-capped summit, an elder leans on a long staff while raising a lantern containing a glowing six-pointed star.',
    advice: 'Give yourself unhurried quiet to listen inward; you only need light enough for the very next step.',
  },
  'major-10-wheel-of-fortune': {
    element: 'Fire',
    archetype: 'Turning of Cycles',
    keywordsUp: ['Turning point', 'Cycles', 'Serendipity', 'Destiny'],
    keywordsRev: ['Resistance to change', 'Delayed turn', 'Repeating pattern', 'Upheaval'],
    upright:
      'A pivotal turn in the cycle is underway. Traditional Waite-Smith meaning points to fate, timing, and fortunate shifts—inviting you to stay centered at the hub while circumstances revolve around you.',
    reversed:
      'Clinging to a fading season or repeating an old loop is slowing the turn. Release what has run its course so fresh momentum can catch.',
    imagery:
      'A golden wheel inscribed with TARO and alchemical glyphs turns in the clouds, surrounded by the four winged living creatures reading books in the corners.',
    advice: 'Move with the turning season rather than against it, anchoring yourself in what stays steady.',
  },
  'major-11-justice': {
    element: 'Air',
    archetype: 'Clear Equilibrium',
    keywordsUp: ['Fairness', 'Truth', 'Accountability', 'Balance'],
    keywordsRev: ['Imbalance', 'Avoided truth', 'Unfairness', 'Unclear terms'],
    upright:
      'Clarity, honesty, and equitable cause-and-effect govern this matter. Placed at XI in the Rider-Waite-Smith order, Justice asks for clear-eyed integrity—weighing facts impartially and honoring what is genuinely fair.',
    reversed:
      'Something feels out of balance, whether a lopsided agreement or an uncomfortable truth left unexamined. Restore equilibrium through transparent honesty.',
    imagery:
      'Enthroned in crimson between two stone pillars, Justice holds a double-edged upright sword in her right hand and evenly balanced golden scales in her left.',
    advice: 'Speak plainly, weigh both sides honestly, and let fairness guide your next decision.',
  },
  'major-12-hanged-man': {
    element: 'Water',
    archetype: 'Illuminated Pause',
    keywordsUp: ['New perspective', 'Pause', 'Surrender', 'Reversal of view'],
    keywordsRev: ['Stalling', 'Fruitless waiting', 'Resisting insight', 'Indecision'],
    upright:
      'A deliberate pause unlocks an insight that hurried action would miss. Waite stresses that the Hanged Man is serene, not suffering—willingly suspending old assumptions to see the entire picture inverted.',
    reversed:
      'Delay has shifted from fruitful reflection into passive stalling. Notice whether you are genuinely waiting for clarity or simply postponing a necessary move.',
    imagery:
      'Suspended calmly by one ankle from a living T-shaped tree with his free leg crossed in a figure four, a soft golden halo radiates around his upturned face.',
    advice: 'Stop forcing the timeline and look at the situation from the exact opposite angle.',
  },
  'major-13-death': {
    element: 'Water',
    archetype: 'Sacred Transformation',
    keywordsUp: ['Ending & renewal', 'Transformation', 'Release', 'Clean slate'],
    keywordsRev: ['Clinging to the past', 'Slow transition', 'Fear of release', 'Lingering chapter'],
    upright:
      'A chapter has genuinely reached its natural close so new life can emerge. In traditional Waite-Smith tarot, Death rarely means literal loss—it marks profound shedding, clearing dead wood, and sunrise after a long night.',
    reversed:
      'Holding tightly to an outgrown role, habit, or expectation is making a natural transition heavier than it needs to be. Let go with dignity.',
    imagery:
      'An armored figure on a pale horse carries a black banner bearing a white mystic rose, while a golden sun rises steadily between two distant towers.',
    advice: 'Honor what this chapter gave you, close the door cleanly, and make room for what is dawning.',
  },
  'major-14-temperance': {
    element: 'Fire',
    archetype: 'Living Alchemy',
    keywordsUp: ['Balance', 'Patience', 'Integration', 'Healing flow'],
    keywordsRev: ['Extremes', 'Impatience', 'Disharmony', 'Overdoing'],
    upright:
      'Skillful blending and unhurried moderation bring lasting harmony. Temperance shows two distinct elements poured seamlessly together—inviting you to find the middle path and let healing happen at its natural pace.',
    reversed:
      'Swinging between extremes or rushing an organic process is unsettling your equilibrium. Dial back intensity and restore steady daily rhythm.',
    imagery:
      'A winged angel stands with one foot on land and one in clear water, pouring liquid effortlessly between two golden chalices as a winding path leads toward a bright distant crown.',
    advice: 'Combine patience with quiet craftsmanship; balance is built through small, steady adjustments.',
  },
  'major-15-devil': {
    element: 'Earth',
    archetype: 'Shadow & Attachment',
    keywordsUp: ['Attachment', 'Temptation', 'Shadow work', 'Binding habits'],
    keywordsRev: ['Liberation', 'Breaking free', 'Awareness', 'Reclaiming power'],
    upright:
      'An unhelpful attachment, craving, or limiting belief is claiming more power than it truly holds. Pamela Colman Smith famously drew the chains loose around the figures’ necks—reminding you that awareness opens the exit.',
    reversed:
      'The spell is breaking. Seeing a pattern clearly allows you to slip the loose chain and reclaim your energy with honesty and self-respect.',
    imagery:
      'A horned figure perches atop a black pedestal holding a downward torch while two chained figures stand below, their collars wide enough to lift off.',
    advice: 'Name what feels binding without shame; the moment you see the chain clearly, you can step free.',
  },
  'major-16-tower': {
    element: 'Fire',
    archetype: 'Sudden Awakening',
    keywordsUp: ['Sudden clarity', 'Breakthrough', 'Upheaval', 'Stripping illusions'],
    keywordsRev: ['Averting collapse', 'Delayed truth', 'Internal shake-up', 'Resisting change'],
    upright:
      'A sudden flash of truth shatters a structure built on shaky ground. Though jarring in the moment, the Tower clears away false scaffolding so you can rebuild on honest, unshakeable bedrock.',
    reversed:
      'You sense a crack in the foundation yet are trying to brace the walls instead of addressing the core issue. Welcome honest revision before pressure builds.',
    imagery:
      'A bolt of golden lightning strikes the crown from a tall stone tower atop a crag amid sparks of light, sending figures tumbling into open air.',
    advice: 'Let outdated assumptions fall cleanly; what survives the lightning is genuinely real.',
  },
  'major-17-star': {
    element: 'Air',
    archetype: 'Quiet Renewal',
    keywordsUp: ['Hope', 'Renewal', 'Clarity', 'Serene faith'],
    keywordsRev: ['Discouragement', 'Weariness', 'Lost spark', 'Disconnection'],
    upright:
      'Calm, luminous hope returns after effort or storm. In the Rider-Waite-Smith tradition, the Star signifies healing, openhearted sincerity, and quiet guidance shining steadily overhead.',
    reversed:
      'Exhaustion or cynicism has temporarily dimmed your sense of possibility. Tend your spirit gently and reconnect with one small thing that feels genuinely alive.',
    imagery:
      'Kneeling beneath one large golden eight-pointed star and seven smaller stars, a figure pours living water simultaneously into a still pool and onto fertile ground.',
    advice: 'Move gently with trust; renewal is already quietly underway.',
  },
  'major-18-moon': {
    element: 'Water',
    archetype: 'Dream & Twilight',
    keywordsUp: ['Intuition', 'Dreams', 'Uncertainty', 'Unseen currents'],
    keywordsRev: ['Clearing fog', 'Revealed illusion', 'Calming fear', 'Emerging facts'],
    upright:
      'Things are not fully illuminated yet, and imagination can magnify shadows along the path. The Moon invites you to walk attentively through twilight—honoring dreams and instincts without mistaking fear for fact.',
    reversed:
      'The mist is beginning to lift. Confusion, unspoken anxieties, or mixed signals are clearing enough for you to distinguish reality from projection.',
    imagery:
      'Beneath a luminous crescent-and-full moon, a winding path rises from dark water past a crayfish, a howling wolf, and a tame dog between two distant towers.',
    advice: 'Hold judgments lightly until daylight arrives, and trust quiet perception over anxious stories.',
  },
  'major-19-sun': {
    element: 'Fire',
    archetype: 'Radiant Vitality',
    keywordsUp: ['Joy', 'Clarity', 'Success', 'Warmth'],
    keywordsRev: ['Temporary cloud', 'Over-optimism', 'Muted joy', 'Inner warmth'],
    upright:
      'Warmth, unmistakable clarity, and wholehearted joy shine over this situation. Waite counts the Sun among the deck’s brightest omens—marking honest fulfillment, vitality, and success shared openly.',
    reversed:
      'Goodness is still present, though slightly muted by fatigue, perfectionism, or holding back enthusiasm. Let yourself enjoy progress even before it is spotless.',
    imagery:
      'Beneath a smiling golden sun and tall sunflowers over a garden wall, a joyful child rides bareback on a white horse carrying a bright red banner.',
    advice: 'Step into the open with warmth and candor; simplicity and joy are your strongest allies.',
  },
  'major-20-judgement': {
    element: 'Fire',
    archetype: 'The Awakening Call',
    keywordsUp: ['Awakening', 'Calling', 'Absolution', 'Renewal'],
    keywordsRev: ['Self-judgment', 'Hesitating to answer', 'Doubt', 'Unfinished past'],
    upright:
      'A clarifying call invites you to rise into a wider, truer chapter. Judgement marks forgiveness of the past, honest reckoning, and answering a deeper vocation with renewed purpose.',
    reversed:
      'Harsh self-criticism or reluctance to leave an old identity behind is muffling the call. Forgive earlier missteps so you can step forward unburdened.',
    imagery:
      'From bright clouds, the angel Gabriel sounds a golden trumpet bearing a cross banner as figures rise with outstretched arms from open coffins upon a wide sea.',
    advice: 'Release old self-reproach and answer what genuinely calls you forward.',
  },
  'major-21-world': {
    element: 'Earth',
    archetype: 'Whole Completion',
    keywordsUp: ['Completion', 'Wholeness', 'Achievement', 'Integration'],
    keywordsRev: ['Loose ends', 'Nearly complete', 'Seeking closure', 'Delayed finish'],
    upright:
      'A meaningful cycle arrives at full, harmonious completion. The World celebrates mastery, integration of every lesson learned along the journey, and readiness for an expanded horizon.',
    reversed:
      'You are close to the finish line, yet one lingering detail or skipped step asks for closure. Complete the final stitch cleanly before beginning anew.',
    imagery:
      'A joyful dancing figure framed inside a green laurel wreath tied with crimson ribbons holds two wands while the four cosmic guardians keep watch at the corners.',
    advice: 'Pause to celebrate how far you have come and seal this chapter with gratitude.',
  },

  // ==================== WANDS (FIRE) ====================
  'wands-01-ace': {
    element: 'Fire',
    keywordsUp: ['Creative spark', 'Bold initiative', 'Inspiration', 'Vitality'],
    keywordsRev: ['Delayed spark', 'Unclear direction', 'Hesitant start', 'Restless energy'],
    upright:
      'A fresh burst of creative fire and bold initiative is handed directly to you. Traditional Waite-Smith meaning heralds enterprise, invention, and the energized beginning of an inspired undertaking.',
    reversed:
      'Potential is simmering beneath the surface without a clear outlet yet. Clarify what truly excites you before scattering effort.',
    imagery:
      'A luminous hand emerges from a cloud grasping a stout wooden wand sprouting bright green leaves above a green valley and distant castle.',
    advice: 'Catch the spark while it is warm and take one concrete step today.',
  },
  'wands-02-two': {
    element: 'Fire',
    keywordsUp: ['Planning', 'Vision', 'Expanding horizons', 'Bold choice'],
    keywordsRev: ['Playing it safe', 'Fear of the unknown', 'Unfocused plans', 'Second-guessing'],
    upright:
      'From a place of solid achievement, you are surveying wider horizons and plotting your next move. The Two of Wands marks strategic vision—balancing what you have built with the courage to reach further.',
    reversed:
      'Comfort with the familiar is making a bigger step feel intimidating. Sketch a practical map so ambition feels grounded rather than overwhelming.',
    imagery:
      'Standing on castle battlements overlooking sea and hills, a figure holds a small globe in one hand while resting the other on a tall wand beside a second mounted wand.',
    advice: 'Look beyond immediate routine and commit to the horizon that stretches you.',
  },
  'wands-03-three': {
    element: 'Fire',
    keywordsUp: ['Expansion', 'Foresight', 'Momentum', 'Early returns'],
    keywordsRev: ['Delays', 'Narrow outlook', 'Impatience', 'Logistical snags'],
    upright:
      'Your earlier efforts are already in motion and beginning to expand outward. Traditionally signifying enterprise, trade, and far-seeing collaboration, the Three of Wands affirms that your ships are underway.',
    reversed:
      'Results are taking longer than expected or small practical bottlenecks need adjustment. Stay patient and refine your logistics rather than abandoning course.',
    imagery:
      'A cloaked figure stands high upon a golden cliff watching three ships sail across a glowing sea while three tall wands anchor the ground beside him.',
    advice: 'Keep your eyes on the wider arc; steady follow-through brings your ventures home.',
  },
  'wands-04-four': {
    element: 'Fire',
    keywordsUp: ['Celebration', 'Homecoming', 'Milestone', 'Shared joy'],
    keywordsRev: ['Unsettled home', 'Skipped celebration', 'Transient peace', 'Minor friction'],
    upright:
      'A joyful milestone, warm gathering, or welcome sense of homecoming awaits. Waite highlights repose, concord, and harmony—inviting you to pause and celebrate what has been solidly built.',
    reversed:
      'A happy milestone is present yet slightly clouded by haste or domestic tension. Slow down enough to honor the people and ground supporting you.',
    imagery:
      'Four tall wands support a lush garland of fruit and flowers in front of a welcoming stone estate while two figures raise bouquets in celebration.',
    advice: 'Mark the milestone openly and let yourself rest in shared warmth.',
  },
  'wands-05-five': {
    element: 'Fire',
    keywordsUp: ['Spirited debate', 'Competition', 'Friction', 'Testing ideas'],
    keywordsRev: ['Avoiding conflict', 'Easing tension', 'Inner friction', 'Compromise'],
    upright:
      'Competing voices, lively rivalry, or overlapping ambitions are jostling for space. In the Rider-Waite-Smith deck, this is spirited sparring rather than malice—friction that can sharpen skill if channeled cleanly.',
    reversed:
      'Tension is either cooling toward compromise or being bottled up to keep superficial peace. Address differences directly and cleanly.',
    imagery:
      'Five youths wave tall staves in a tangled, energetic skirmish beneath a clear blue sky—each aiming in a slightly different direction.',
    advice: 'Turn noise into constructive focus by agreeing on one clear goal before debating methods.',
  },
  'wands-06-six': {
    element: 'Fire',
    keywordsUp: ['Recognition', 'Victory', 'Confidence', 'Public progress'],
    keywordsRev: ['Seeking applause', 'Delayed credit', 'Private doubt', 'Ego check'],
    upright:
      'Hard-won effort meets visible progress and well-earned recognition. The Six of Wands represents triumph, momentum, and walking forward with quiet confidence supported by others.',
    reversed:
      'External praise may feel slow in arriving, or pride is getting ahead of teamwork. Anchor your confidence in real craftsmanship rather than applause.',
    imagery:
      'Wearing a laurel wreath atop a white horse, a rider holds a garlanded wand aloft while a cheering crowd walks alongside raising five wands.',
    advice: 'Accept recognition graciously and remember everyone who helped carry the effort.',
  },
  'wands-07-seven': {
    element: 'Fire',
    keywordsUp: ['Standing firm', 'Courage', 'High ground', 'Conviction'],
    keywordsRev: ['Overwhelmed', 'Defensive fatigue', 'Yielding too fast', 'Scattered defense'],
    upright:
      'You hold the high ground, even while challenges press upward from below. Traditional Waite-Smith meaning speaks of valor and perseverance—staying true to your stance with resilient conviction.',
    reversed:
      'Trying to fight on every front at once is draining your reserves. Choose which boundary truly matters and drop unnecessary battles.',
    imagery:
      'Standing atop a green hill in mismatched boots, a determined figure braces a wand against six staves thrust upward from below.',
    advice: 'Hold your principles steadily; you have more leverage than the pressure makes it seem.',
  },
  'wands-08-eight': {
    element: 'Fire',
    keywordsUp: ['Swift motion', 'News arriving', 'Alignment', 'Clear runway'],
    keywordsRev: ['Rushed errors', 'Slowdowns', 'Crossed signals', 'Impatience'],
    upright:
      'Things are accelerating rapidly with the runway suddenly clear. The Eight of Wands signals swift developments, incoming messages, travel, or decisive momentum landing right on target.',
    reversed:
      'Haste or miscommunication could trip up otherwise strong progress. Double-check details and let timing click into place.',
    imagery:
      'Eight leafy wands streak cleanly in parallel flight across an open sky above a quiet river and green hills.',
    advice: 'Act decisively while momentum is high, keeping your aim clean and uncomplicated.',
  },
  'wands-09-nine': {
    element: 'Fire',
    keywordsUp: ['Resilience', 'Guarded wisdom', 'Last stretch', 'Perseverance'],
    keywordsRev: ['Exhaustion', 'Hyper-vigilance', 'Burnout', 'Dropping old armor'],
    upright:
      'You have weathered much and earned hard-won wisdom, even if you feel weary near the finish line. The Nine of Wands honors quiet endurance—reminding you that your experience is your strongest shield.',
    reversed:
      'Carrying old armor into a safe room is wearing you thin. Rest, accept help, and distinguish present reality from past wounds.',
    imagery:
      'A bandaged figure leans watchfully on one wand before a sturdy fence of eight upright staves stretching across the hillside.',
    advice: 'Pace your final stretch wisely and let yourself set down armor you no longer need.',
  },
  'wands-10-ten': {
    element: 'Fire',
    keywordsUp: ['Heavy load', 'Responsibility', 'Overcommitment', 'Near completion'],
    keywordsRev: ['Setting burdens down', 'Delegation', 'Relief', 'Unsustainable strain'],
    upright:
      'Success has brought a heavy armful of duties that is starting to obscure your view ahead. Traditional lore warns against carrying everything solo when the destination is already in sight.',
    reversed:
      'It is time to put down what does not belong to you, simplify commitments, or share the load so effort stays sustainable.',
    imagery:
      'Bent forward beneath a dense bundle of ten heavy wands, a traveler trudges steadily toward a sunlit town just ahead.',
    advice: 'Prune non-essential obligations and ask for support rather than muscling through alone.',
  },
  'wands-11-page': {
    element: 'Fire',
    keywordsUp: ['Curiosity', 'Exciting news', 'Fresh enthusiasm', 'Exploration'],
    keywordsRev: ['Restless starts', 'Unfocused hype', 'Delayed message', 'Shyness'],
    upright:
      'Eager curiosity, bright news, or an inspiring new spark invites playful exploration. The Page of Wands brings apprentice fire—bold enough to try something new without needing perfection first.',
    reversed:
      'Enthusiasm is flickering between too many ideas or hesitating before the first draft. Pick one small experiment and play it through.',
    imagery:
      'In a tunic patterned with salamanders, a bright-eyed youth examines a tall sprouting wand with wonder amid sunlit desert hills.',
    advice: 'Stay curious, explore boldly, and follow what makes your energy light up.',
  },
  'wands-12-knight': {
    element: 'Fire',
    keywordsUp: ['Bold action', 'Adventure', 'Passion', 'Fearless drive'],
    keywordsRev: ['Impulsiveness', 'Haste', 'Burnout', 'Scattered charge'],
    upright:
      'Daring energy, passion, and swift change surge forward. Waite notes departure, adventure, and spirited action—encouraging courageous movement while keeping your seat steady.',
    reversed:
      'Charging ahead without looking—or frustration over slow pace—risks unnecessary detours. Channel heat into purposeful, steady execution.',
    imagery:
      'Plumed with flame-red feathers, an armored knight charges across desert sands on a rearing chestnut steed, raising his wand eagerly forward.',
    advice: 'Bring full courage to the moment, pairing bold speed with a clear destination.',
  },
  'wands-13-queen': {
    element: 'Fire',
    keywordsUp: ['Warm confidence', 'Magnetism', 'Independence', 'Creative leadership'],
    keywordsRev: ['Self-doubt', 'Jealousy', 'Dimming your light', 'Restless temper'],
    upright:
      'Radiant self-assurance, creative warmth, and natural magnetism command the room effortlessly. The Queen of Wands knows her worth without needing to prove it, uplifting others through vivid authenticity.',
    reversed:
      'Comparing yourself to others or shrinking to fit expectations has dulled your natural spark. Reclaim your warmth and stand comfortably in your own voice.',
    imagery:
      'Enthroned beside carved lions holding a sunflower and blooming wand, she sits serenely while a sleek black cat rests alertly at her feet.',
    advice: 'Lead with unforced warmth, humor, and unmistakable self-trust.',
  },
  'wands-14-king': {
    element: 'Fire',
    keywordsUp: ['Visionary leadership', 'Bold mastery', 'Entrepreneurial fire', 'Honor'],
    keywordsRev: ['Impatience', 'Overbearing tone', 'Unrealistic haste', 'Cooled ambition'],
    upright:
      'Big-picture vision backed by experienced, courageous action defines this card. The King of Wands inspires through integrity, decisive initiative, and the confidence to turn bold ideas into living enterprises.',
    reversed:
      'Impatience or expecting everyone to match your exact pace may create unnecessary friction. Pair bold leadership with generous listening.',
    imagery:
      'Wearing a flame-shaped crown and salamander mantle, the King sits upright on a lion-carved throne holding a living wand while a small salamander rests beside him.',
    advice: 'Champion the larger vision with generosity, courage, and steady follow-through.',
  },

  // ==================== CUPS (WATER) ====================
  'cups-01-ace': {
    element: 'Water',
    keywordsUp: ['Emotional renewal', 'Open heart', 'Compassion', 'Creative overflow'],
    keywordsRev: ['Guarded heart', 'Bottled feelings', 'Emotional drain', 'Quiet longing'],
    upright:
      'A wellspring of affection, emotional renewal, and heartfelt inspiration overflows. In the Rider-Waite-Smith tradition, the Ace of Cups blesses new love, deep peace, and creative grace.',
    reversed:
      'Feelings are being held back out of caution or exhaustion. Tend your own heart gently before trying to pour for everyone else.',
    imagery:
      'A radiant hand offers an overflowing golden chalice spilling five streams into a lotus-strewn pond as a white dove descends toward it.',
    advice: 'Keep your heart receptive; let genuine warmth flow in and out without forcing it.',
  },
  'cups-02-two': {
    element: 'Water',
    keywordsUp: ['Mutual bond', 'Partnership', 'Reconciliation', 'Shared trust'],
    keywordsRev: ['Misunderstanding', 'Uneven exchange', 'Guardedness', 'Distance'],
    upright:
      'Sincere mutual respect, partnership, and heartfelt harmony meet on equal ground. The Two of Cups reflects two people—or two parts of yourself—recognizing each other with warmth and goodwill.',
    reversed:
      'A subtle disconnect or unspoken hurt is making an exchange feel uneven. Honest, gentle conversation can restore balance quickly.',
    imagery:
      'Two figures face one another raising golden chalices in mutual pledge beneath the winged lion-headed caduceus of harmony.',
    advice: 'Meet the other person halfway with openness, respect, and clear appreciation.',
  },
  'cups-03-three': {
    element: 'Water',
    keywordsUp: ['Friendship', 'Celebration', 'Community', 'Shared abundance'],
    keywordsRev: ['Social fatigue', 'Overindulgence', 'Feeling left out', 'Gossip'],
    upright:
      'Joy multiplies when shared among trusted friends and kindred spirits. Waite associates the Three of Cups with happy outcomes, hospitality, and lighthearted celebration of collective abundance.',
    reversed:
      'Social noise or overextension may be leaving you drained rather than nourished. Prioritize genuine connection over crowded obligations.',
    imagery:
      'Three companions dance in a sunlit circle raising their golden cups high above a harvest ground strewn with pumpkins, grapes, and flowers.',
    advice: 'Gather with people who genuinely lift your spirit and toast what is going well.',
  },
  'cups-04-four': {
    element: 'Water',
    keywordsUp: ['Contemplation', 'Restlessness', 'Re-evaluation', 'Missed offering'],
    keywordsRev: ['Fresh engagement', 'Waking up', 'Accepting a chance', 'Moving on'],
    upright:
      'A quiet lull or emotional weariness has turned your gaze inward—perhaps so tightly that a fresh offering right beside you goes unnoticed. Pause to reflect, then look up with fresh eyes.',
    reversed:
      'Apathy is lifting as curiosity returns. You are ready to step out of a rut and engage with a meaningful new possibility.',
    imagery:
      'Seated cross-armed beneath a leafy tree, a figure stares at three cups on the grass while a fourth chalice is offered from a cloud at his side.',
    advice: 'Honor your need for quiet, then lift your gaze to see what is newly available.',
  },
  'cups-05-five': {
    element: 'Water',
    keywordsUp: ['Grief', 'Disappointment', 'What remains', 'Perspective'],
    keywordsRev: ['Acceptance', 'Healing', 'Turning forward', 'Forgiveness'],
    upright:
      'Regret over what spilled is real and deserves honest feeling—yet it is not the whole story. Waite highlights the two full cups still standing directly behind the mourner, waiting for the moment you turn around.',
    reversed:
      'The sharpest edge of disappointment is softening into acceptance and quiet renewal. Gather what survived and cross the bridge toward home.',
    imagery:
      'A dark-cloaked figure bows his head before three overturned chalices while two upright cups stand behind him beside a bridge leading to a sturdy house.',
    advice: 'Allow honest grief without forgetting what still stands whole behind you.',
  },
  'cups-06-six': {
    element: 'Water',
    keywordsUp: ['Nostalgia', 'Kindness', 'Roots', 'Innocent joy'],
    keywordsRev: ['Stuck in the past', 'Outgrown memories', 'Moving forward', 'Fresh start'],
    upright:
      'Warm memories, simple kindness, or a comforting thread from your past brings sweetness to the present. The Six of Cups evokes innocence, generosity, and remembering what truly mattered early on.',
    reversed:
      'Looking backward too long can keep you from living fully today. Carry the warmth of your roots forward without trying to recreate yesterday.',
    imagery:
      'In a quiet sunlit courtyard, an older child offers a younger one a golden cup brimming with white stars of blossom while five more chalices stand nearby.',
    advice: 'Bring simple, unguarded kindness into today and honor the roots that shaped you.',
  },
  'cups-07-seven': {
    element: 'Water',
    keywordsUp: ['Imagination', 'Many options', 'Daydreaming', 'Discernment'],
    keywordsRev: ['Clarity', 'Narrowing choices', 'Grounded focus', 'Cutting through illusion'],
    upright:
      'A rich array of visions, wishes, and tempting possibilities shimmers before you—not all of them equally solid. Traditional Waite-Smith advice is clear: enjoy imagination, then test which option holds real substance.',
    reversed:
      'The fog of too many choices is parting. You are ready to choose one grounded path and turn daydream into real action.',
    imagery:
      'A silhouetted figure gazes up at seven chalices floating in clouds, each holding a different vision—castle, jewels, wreath, dragon, shrouded figure, serpent, and head.',
    advice: 'Choose one concrete vision that truly serves you rather than chasing every mirage.',
  },
  'cups-08-eight': {
    element: 'Water',
    keywordsUp: ['Walking away', 'Seeking deeper meaning', 'Transition', 'Outgrowing'],
    keywordsRev: ['Lingering too long', 'Fear of leaving', 'Returning to finish', 'Hesitation'],
    upright:
      'Even though what you built is intact, your heart knows it is time to seek deeper meaning beyond it. The Eight of Cups honors the quiet courage of leaving behind what no longer nourishes your spirit.',
    reversed:
      'Uncertainty about what lies beyond the hills is keeping you lingering beside cups that already feel empty. Trust your quiet inner nudge.',
    imagery:
      'Under a dim eclipsing moon, a cloaked traveler leans on a staff and climbs into rocky hills, leaving eight neatly stacked chalices behind on the shore.',
    advice: 'Follow the deeper calling honestly, even if leaving familiar ground feels bittersweet.',
  },
  'cups-09-nine': {
    element: 'Water',
    keywordsUp: ['Contentment', 'Wish fulfilled', 'Gratitude', 'Satisfaction'],
    keywordsRev: ['Empty indulgence', 'Wanting more', 'Inner vs outer comfort', 'Smugness'],
    upright:
      'Warm satisfaction, emotional comfort, and a welcome wish fulfilled mark this moment. Long known in traditional tarot as the Wish Card, the Nine of Cups celebrates savoring good fortune with gratitude.',
    reversed:
      'Surface comfort alone is not fully satisfying a deeper longing. Check what truly fulfills your spirit rather than merely looking impressive.',
    imagery:
      'A cheerful figure sits comfortably with folded arms before a draped curved shelf displaying nine gleaming golden chalices.',
    advice: 'Savor what is rich and good right now with sincere, generous gratitude.',
  },
  'cups-10-ten': {
    element: 'Water',
    keywordsUp: ['Lasting harmony', 'Belonging', 'Emotional fulfillment', 'Peace at home'],
    keywordsRev: ['Strained harmony', 'Unspoken tension', 'Redefining home', 'Delayed peace'],
    upright:
      'Deep emotional peace, shared belonging, and wholehearted fulfillment shine over your relationships and home. The Ten of Cups crowns the suit of Water with enduring love and gratitude.',
    reversed:
      'Idealized expectations of harmony may be hiding small tensions that need gentle care. Nurture real connection rather than chasing a picture-perfect façade.',
    imagery:
      'A couple embraces with outstretched arms beneath a rainbow arc of ten golden cups while two children dance beside a cozy home and quiet stream.',
    advice: 'Invest in the bonds and rhythms that make your life feel genuinely like home.',
  },
  'cups-11-page': {
    element: 'Water',
    keywordsUp: ['Gentle message', 'Creative wonder', 'Sensitivity', 'Open curiosity'],
    keywordsRev: ['Shy feelings', 'Moodiness', 'Creative doubt', 'Over-sensitivity'],
    upright:
      'A tender message, playful creative whim, or unexpected flash of intuition brings delight. The Page of Cups invites you to stay open to gentle surprises and trust quiet artistic instincts.',
    reversed:
      'Guarding your sensitivity or dismissing an imaginative nudge as impractical may close off a sweet insight. Treat your feelings with curiosity.',
    imagery:
      'Standing by gentle waves in a floral tunic, a reflective youth gazes in amused surprise at a small fish peeking straight out of his golden chalice.',
    advice: 'Welcome subtle creative prompts and stay playfully open to pleasant surprises.',
  },
  'cups-12-knight': {
    element: 'Water',
    keywordsUp: ['Heartfelt invitation', 'Romance', 'Idealism', 'Artistic pursuit'],
    keywordsRev: ['Unrealistic dreams', 'Mood swings', 'Mixed signals', 'Fickle follow-through'],
    upright:
      'A gracious offer, romantic gesture, or heartfelt creative quest arrives with poetic charm. The Knight of Cups moves steadily toward beauty and meaning—guided by sincerity and imagination.',
    reversed:
      'Chasing an idealized mood or making warm promises without follow-through can create confusion. Pair poetic vision with steady action.',
    imagery:
      'Wearing a winged helm and fish-patterned cloak, a knight rides a calm white horse beside a winding river, extending a golden chalice steadily ahead.',
    advice: 'Follow what moves your heart with grace, keeping your feet grounded in honest action.',
  },
  'cups-13-queen': {
    element: 'Water',
    keywordsUp: ['Deep empathy', 'Emotional wisdom', 'Calm intuition', 'Nurturing grace'],
    keywordsRev: ['Absorbing others’ stress', 'Blurred boundaries', 'Emotional fatigue', 'Inward withdrawal'],
    upright:
      'Calm, luminous empathy and clear intuitive depth anchor this moment. The Queen of Wands acts through fire; the Queen of Cups heals through serene emotional presence—feeling deeply without losing her center.',
    reversed:
      'Carrying everyone else’s emotions as if they were your own is draining your calm. Restore gentle emotional boundaries and replenish your quiet waters.',
    imagery:
      'Seated on a stone throne at the water’s edge carved with sea nymphs, she gazes thoughtfully into an ornate closed chalice held gently in both hands.',
    advice: 'Trust your compassionate intuition while keeping gentle, healthy emotional boundaries.',
  },
  'cups-14-king': {
    element: 'Water',
    keywordsUp: ['Emotional mastery', 'Wise counsel', 'Compassion', 'Steady calm'],
    keywordsRev: ['Suppressed feelings', 'Moody detachment', 'Overwhelmed calm', 'Unclear motives'],
    upright:
      'Mature emotional poise, diplomacy, and generous wisdom guide you through choppy waters. The King of Cups sits calmly on a sea throne—feeling deeply while staying balanced, fair, and reassuring.',
    reversed:
      'Keeping feelings tightly locked away or letting quiet turbulence steer decisions undermines calm leadership. Acknowledge what you feel with steadiness.',
    imagery:
      'Enthroned on a stone platform floating amid rolling waves, the King holds chalice and scepter steadily while a ship sails and a fish leaps in the background.',
    advice: 'Respond with steady empathy and composed diplomacy; calm presence steadies the whole room.',
  },

  // ==================== SWORDS (AIR) ====================
  'swords-01-ace': {
    element: 'Air',
    keywordsUp: ['Breakthrough clarity', 'Truth', 'Decisive insight', 'Fresh mind'],
    keywordsRev: ['Mental fog', 'Sharp words', 'Unclear premise', 'Overthinking'],
    upright:
      'A crisp, unmistakable flash of truth cuts cleanly through confusion. In Waite’s tradition, the Ace of Swords brings intellectual clarity, decisive resolve, and the courage to name reality plainly.',
    reversed:
      'Muddled assumptions or cutting speech are clouding clear thinking. Slow down and verify the facts before speaking or deciding.',
    imagery:
      'A bright hand emerges from clouds gripping an upright silver sword crowned with a golden circlet draped in olive and palm branches above jagged peaks.',
    advice: 'Cut straight to the honest core of the matter with clear, unadorned truth.',
  },
  'swords-02-two': {
    element: 'Air',
    keywordsUp: ['Crossroads', 'Stalemate', 'Weighing options', 'Guarded truce'],
    keywordsRev: ['Decision emerging', 'Removing blindfold', 'Information overload', 'Breaking deadlock'],
    upright:
      'You are holding two valid options in delicate suspension, reluctant to disturb a fragile calm. The Two of Swords signals a temporary truce—helpful for catching your breath, yet eventually asking for a clear choice.',
    reversed:
      'The stalemate can no longer hold; removing the blindfold reveals the key detail needed to decide and move forward.',
    imagery:
      'Blindfolded on a stone bench before a rocky sea under a crescent moon, a figure balances two heavy crossed swords evenly over her heart.',
    advice: 'Take off the blindfold, look directly at the facts, and make one clean choice.',
  },
  'swords-03-three': {
    element: 'Air',
    keywordsUp: ['Heartache', 'Painful truth', 'Honest release', 'Grief'],
    keywordsRev: ['Healing ache', 'Forgiveness', 'Releasing sorrow', 'Softening clouds'],
    upright:
      'An honest sorrow, sharp truth, or emotional sting asks to be felt cleanly rather than denied. Though unmistakable, the Three of Swords clears stagnant air—opening the door to genuine healing once truth is faced.',
    reversed:
      'The sharpest pain is passing, and forgiveness or perspective is beginning to mend the ache. Let yourself release old hurt instead of replaying it.',
    imagery:
      'Three slender swords pierce cleanly through a vivid red heart suspended before dark rain clouds and falling rain.',
    advice: 'Meet painful truth with tenderness and honesty; feeling it cleanly is how healing begins.',
  },
  'swords-04-four': {
    element: 'Air',
    keywordsUp: ['Rest', 'Recovery', 'Quiet retreat', 'Mental reset'],
    keywordsRev: ['Restlessness', 'Returning to action', 'Skipping rest', 'Exhaustion'],
    upright:
      'Deliberate rest and mental quiet are not avoidance—they are essential medicine right now. Waite names this card truce and sanctuary, calling you to step away from strain so clarity can regenerate.',
    reversed:
      'Either you are pushing past exhaustion when rest is overdue, or a season of recovery is complete and it is time to re-enter the world gently.',
    imagery:
      'A serene effigy lies with folded hands atop a quiet stone tomb beneath a stained-glass window while three swords hang on the wall and one rests horizontally below.',
    advice: 'Give your mind genuine, guilt-free rest before taking up the next challenge.',
  },
  'swords-05-five': {
    element: 'Air',
    keywordsUp: ['Hollow victory', 'Friction', 'Self-interest', 'Choosing battles'],
    keywordsRev: ['De-escalation', 'Making amends', 'Walking away', 'Learning from conflict'],
    upright:
      'Winning an argument at the cost of trust leaves everyone poorer. The Five of Swords asks you to look honestly at conflict—recognizing where ego is fighting to be right rather than building something worthwhile.',
    reversed:
      'Tension is ready to cool. Stepping away from a pointless battle or offering a sincere repair restores dignity and peace.',
    imagery:
      'A smirking figure gathers three swords as two others lie on the ground and two defeated companions walk slowly away toward choppy water.',
    advice: 'Ask whether winning this point is worth the cost; protect integrity over ego.',
  },
  'swords-06-six': {
    element: 'Air',
    keywordsUp: ['Transition', 'Calmer waters', 'Leaving strain behind', 'Gradual healing'],
    keywordsRev: ['Unfinished baggage', 'Delayed departure', 'Looking back', 'Bumpy crossing'],
    upright:
      'You are quietly crossing from turbulent waters toward calmer shores. Even if the journey feels bittersweet or hushed, the Six of Swords affirms steady progress away from past difficulty.',
    reversed:
      'Resistance to leaving familiar turbulence—or unresolved baggage carried in the boat—is slowing the crossing. Travel lighter.',
    imagery:
      'A ferryman poles a wooden boat carrying a cloaked passenger and child across grey water toward distant green shores, six upright swords standing in the bow.',
    advice: 'Keep moving steadily toward calmer ground; you do not need every answer to leave stormier waters behind.',
  },
  'swords-07-seven': {
    element: 'Air',
    keywordsUp: ['Strategy', 'Cleverness', 'Working quietly', 'Caution'],
    keywordsRev: ['Coming clean', 'Rethinking tactics', 'Exposed shortcut', 'Honest reset'],
    upright:
      'Resourceful strategy and tactful independence can accomplish what blunt force cannot—yet take care not to cut ethical corners or fool yourself. Notice whether discretion or transparency serves you best.',
    reversed:
      'A shortcut or unspoken tactic is no longer working. Choosing straightforward honesty brings relief and stronger footing.',
    imagery:
      'Stepping softly away from a colorful encampment, a figure carries five swords over his shoulder while glancing back at two left planted in the earth.',
    advice: 'Use clever strategy with clean integrity, and notice if direct honesty is actually simpler.',
  },
  'swords-08-eight': {
    element: 'Air',
    keywordsUp: ['Feeling trapped', 'Limiting beliefs', 'Analysis paralysis', 'Self-doubt'],
    keywordsRev: ['New perspective', 'Releasing fear', 'Finding the exit', 'Self-liberation'],
    upright:
      'Circumstances feel restrictive, yet much of the cage is built from anxious assumptions. Like the loose chains of the Devil, the path forward in the Eight of Swords is actually open once the blindfold comes off.',
    reversed:
      'Mental knots are loosening as you test your assumptions against reality. One small, grounded step proves you have far more agency than fear claimed.',
    imagery:
      'Blindfolded and loosely bound amid eight upright swords along a muddy shore, a figure stands with an unobstructed path directly in front of her feet.',
    advice: 'Question the story telling you that you are stuck, and take one small testable step.',
  },
  'swords-09-nine': {
    element: 'Air',
    keywordsUp: ['Worry', 'Sleepless thoughts', 'Anxiety', 'Catastrophizing'],
    keywordsRev: ['Morning light', 'Sharing the burden', 'Easing anxiety', 'Perspective returning'],
    upright:
      'Late-night worry is magnifying fears far larger than daylight reality. The Nine of Swords recognizes genuine mental strain while reminding you that thoughts rehearsed in the dark are rarely as dire as they feel.',
    reversed:
      'Dawn is breaking on anxious thoughts. Talking honestly with someone you trust or writing worries down shrinks them back to manageable size.',
    imagery:
      'Sitting upright in bed covering her face beneath a quilted blanket, a figure sits beneath nine dark swords mounted evenly across a black wall.',
    advice: 'Step out of spiraling thoughts into daylight, breath, and candid conversation.',
  },
  'swords-10-ten': {
    element: 'Air',
    keywordsUp: ['Final closure', 'Rock bottom passed', 'Clean ending', 'New dawn'],
    keywordsRev: ['Recovery', 'Rising again', 'Refusing defeat', 'Lingering ache'],
    upright:
      'An exhausting struggle or outdated mindset has reached absolute finality—which means the worst is already behind you. On Pamela Colman Smith’s horizon, clear golden dawn is already breaking beneath the dark sky.',
    reversed:
      'You are actively mending and rising from a difficult ending. Leave the old battleground behind and turn steadily toward the light.',
    imagery:
      'Ten swords rest across a fallen figure beside still water while a crisp golden sunrise brightens the entire lower horizon.',
    advice: 'Accept that the old struggle is truly finished and let the clean morning begin.',
  },
  'swords-11-page': {
    element: 'Air',
    keywordsUp: ['Sharp curiosity', 'Alert mind', 'Candid inquiry', 'Fresh ideas'],
    keywordsRev: ['Hasty talk', 'Restless gossip', 'Scattered focus', 'Defensiveness'],
    upright:
      'Quick perception, sharp questioning, and watchful curiosity are wide awake. The Page of Swords invites clear research, honest questions, and staying alert to subtle details in the wind.',
    reversed:
      'Speaking before verifying or getting tangled in reactive debate can undercut your insight. Pair sharp wit with patience and tact.',
    imagery:
      'Standing on windswept high ground beneath drifting clouds and soaring birds, an alert youth grips an upright sword with both hands while glancing vigilantly behind.',
    advice: 'Ask crisp questions, gather real facts, and stay nimble without rushing to conclusions.',
  },
  'swords-12-knight': {
    element: 'Air',
    keywordsUp: ['Swift intellect', 'Decisive charge', 'Direct speech', 'Bold clarity'],
    keywordsRev: ['Blunt haste', 'Talking over others', 'Unchecked speed', 'Tunnel vision'],
    upright:
      'Incisive speed, fearless candor, and laser-sharp focus cut straight through hesitation. The Knight of Swords charges into problem-solving at full gallop—brilliant when aligned with clear purpose.',
    reversed:
      'Moving faster than empathy or facts can keep up risks sharp collisions. Slow down by one breath so your clarity lands cleanly.',
    imagery:
      'Leaning forward into a rushing wind beneath bending trees, an armored knight spurs a white steed at full speed with sword raised ahead.',
    advice: 'Act boldly on clear truth, remembering to bring consideration alongside speed.',
  },
  'swords-13-queen': {
    element: 'Air',
    keywordsUp: ['Clear boundaries', 'Independent mind', 'Perceptive truth', 'Candor'],
    keywordsRev: ['Cold detachment', 'Harsh criticism', 'Bitterness', 'Over-guarding'],
    upright:
      'Unclouded discernment, wit, and graceful boundaries shine here. The Queen of Swords has earned clarity through real experience—seeing straight through flattery or fog while speaking truth cleanly.',
    reversed:
      'Sharp perception risks tipping into cynicism or icy distance. Keep your high clarity while leaving room for human warmth.',
    imagery:
      'Seated upright on a stone throne carved with butterflies and clouds, she holds an upright sword in her right hand and extends her left hand openly toward the sky.',
    advice: 'Communicate with crystal clarity, fair boundaries, and quiet self-respect.',
  },
  'swords-14-king': {
    element: 'Air',
    keywordsUp: ['Sound judgment', 'Intellectual authority', 'Objectivity', 'Integrity'],
    keywordsRev: ['Rigidity', 'Over-rationalizing', 'Cold verdict', 'Biased logic'],
    upright:
      'Calm analytical mastery, principled ethics, and unbiased judgment anchor this card. The King of Swords weighs complex matters from high altitude, choosing what is sound and just over impulse.',
    reversed:
      'Relying solely on detached logic—or using intellect to dominate—misses vital human nuance. Balance sharp reasoning with fair-minded humility.',
    imagery:
      'Enthroned facing directly forward beneath clear clouds and soaring birds, the King holds an upright sword poised with calm, unhurried authority.',
    advice: 'Lead with impartial judgment, clear principles, and well-reasoned counsel.',
  },

  // ==================== PENTACLES (EARTH) ====================
  'pentacles-01-ace': {
    element: 'Earth',
    keywordsUp: ['Tangible opportunity', 'Prosperity', 'Grounded seed', 'Wellbeing'],
    keywordsRev: ['Missed opening', 'Slow grounding', 'Scattered resources', 'Impractical plan'],
    upright:
      'A real, practical seed of prosperity, health, or tangible progress is placed in your hand. In the Rider-Waite-Smith tradition, the Ace of Pentacles promises durable results when tended steadily.',
    reversed:
      'A promising material opportunity needs firmer footing, clearer budgeting, or steadier follow-through before it can take root.',
    imagery:
      'A glowing hand extends a large golden pentacle from clouds above a lush lily garden framed by a flowered archway leading to distant mountains.',
    advice: 'Say yes to the grounded opportunity and build it patiently from solid roots.',
  },
  'pentacles-02-two': {
    element: 'Earth',
    keywordsUp: ['Adaptability', 'Juggling priorities', 'Flow', 'Resourceful balance'],
    keywordsRev: ['Overstretched', 'Dropped balls', 'Disorganization', 'Financial wobble'],
    upright:
      'Nimble balance keeps shifting responsibilities moving smoothly even on rolling seas. The Two of Pentacles encourages lightness, adaptability, and smart rhythm as you juggle competing demands.',
    reversed:
      'Too many spinning plates are straining your bandwidth. Simplify your calendar and stabilize one priority before adding another.',
    imagery:
      'A nimble figure dances along a shoreline juggling two golden pentacles linked inside a looping green infinity ribbon as two ships ride tall waves behind.',
    advice: 'Stay flexible and keep a light rhythm, trimming extras if the balance wobbles.',
  },
  'pentacles-03-three': {
    element: 'Earth',
    keywordsUp: ['Craftsmanship', 'Collaboration', 'Skill building', 'Quality work'],
    keywordsRev: ['Misaligned team', 'Rushed craft', 'Working in a silo', 'Unappreciated skill'],
    upright:
      'Dedicated craftsmanship and respectful teamwork build something genuinely enduring. Waite ties the Three of Pentacles to mastery, constructive feedback, and pride in work done well.',
    reversed:
      'Unclear roles, cutting corners, or working in isolation is holding back quality. Realign expectations and welcome skilled collaboration.',
    imagery:
      'Inside a vaulted cathedral arch, a sculptor stands on a wooden bench carving three pentacles while an architect and monk consult the blueprint together.',
    advice: 'Invest in quality craft and collaborate openly with people whose skills complement yours.',
  },
  'pentacles-04-four': {
    element: 'Earth',
    keywordsUp: ['Security', 'Conservation', 'Boundaries', 'Holding tight'],
    keywordsRev: ['Loosening grip', 'Generosity', 'Fear of scarcity', 'Over-spending'],
    upright:
      'Careful stewardship has created stability, yet holding too tightly out of fear of loss can block healthy flow. Balance wise protection with enough openness for life to circulate.',
    reversed:
      'You are either ready to relax an overly guarded stance and share more freely, or needing to tighten careless leaks in time and resources.',
    imagery:
      'Seated solidly outside a town, a crowned figure clutches one pentacle tightly to his chest, balances another atop his head, and pins two beneath his feet.',
    advice: 'Protect your foundation sensibly without letting scarcity fear freeze your generosity.',
  },
  'pentacles-05-five': {
    element: 'Earth',
    keywordsUp: ['Hardship', 'Feeling left out', 'Scarcity stress', 'Nearby shelter'],
    keywordsRev: ['Turning the corner', 'Accepting help', 'Recovery', 'Renewed warmth'],
    upright:
      'Material strain, fatigue, or feeling out in the cold weighs heavily right now—yet support is closer than it appears. In Pamela Colman Smith’s art, the glowing sanctuary window shines right above the travelers’ heads.',
    reversed:
      'Lean times are easing as practical relief, community support, or renewed confidence returns. Let help in without pride.',
    imagery:
      'Two weary figures trudge through falling snow past a brightly lit stained-glass window decorated with five glowing golden pentacles.',
    advice: 'Look up and ask for the support already nearby; you do not have to weather hardship alone.',
  },
  'pentacles-06-six': {
    element: 'Earth',
    keywordsUp: ['Generosity', 'Fair exchange', 'Reciprocity', 'Support'],
    keywordsRev: ['Strings attached', 'Uneven giving', 'Debt', 'Over-extending'],
    upright:
      'Balanced giving and receiving restores prosperity to everyone involved. The Six of Pentacles highlights fair exchange—sharing abundance wisely when you have plenty and accepting support graciously when needed.',
    reversed:
      'Check for lopsided dynamics, hidden strings, or giving past your real capacity. Healthy generosity respects both parties’ dignity.',
    imagery:
      'Holding balanced scales in one hand, a prosperous merchant places coins thoughtfully into the outstretched hands of two kneeling figures.',
    advice: 'Practice fair, clean reciprocity—give freely where you can and receive without guilt.',
  },
  'pentacles-07-seven': {
    element: 'Earth',
    keywordsUp: ['Patient harvest', 'Long view', 'Evaluating growth', 'Steady effort'],
    keywordsRev: ['Impatience', 'Questioning return', 'Unfocused effort', 'Short-term thinking'],
    upright:
      'You have planted well and real fruit is forming, even if the full harvest asks for a little more patience. Pause to inspect what is thriving and adjust where needed rather than uprooting your work early.',
    reversed:
      'Frustration over slow visible returns—or pouring effort into low-yield habits—calls for a candid review of where your energy actually bears fruit.',
    imagery:
      'Resting both hands atop his hoe, a gardener gazes contemplatively at a lush green shrub heavy with seven gleaming golden pentacles.',
    advice: 'Trust steady compounding growth, and prune what is not bearing real fruit.',
  },
  'pentacles-08-eight': {
    element: 'Earth',
    keywordsUp: ['Diligence', 'Mastery', 'Apprenticeship', 'Focused craft'],
    keywordsRev: ['Perfectionism', 'Tedium', 'Rushed details', 'Lack of focus'],
    upright:
      'Quiet, absorbed practice is turning raw talent into unmistakable mastery. The Eight of Pentacles honors devotion to detail—showing up day after day and refining your craft with patience.',
    reversed:
      'Monotony, perfectionist paralysis, or cutting corners is dulling your satisfaction. Reconnect with the joy of doing one small piece exceptionally well.',
    imagery:
      'Seated steadily at a wooden workbench outside a distant town, an artisan chisels his eighth golden pentacle beside six finished coins displayed neatly in a row.',
    advice: 'Stay absorbed in honest craft; consistent daily refinement produces lasting excellence.',
  },
  'pentacles-09-nine': {
    element: 'Earth',
    keywordsUp: ['Self-reliance', 'Refined abundance', 'Grace', 'Earned comfort'],
    keywordsRev: ['Overwork', 'Living beyond means', 'Guarded independence', 'Restless comfort'],
    upright:
      'Gracious independence and the calm enjoyment of hard-earned abundance surround you. The Nine of Pentacles celebrates self-sufficiency, discerning taste, and walking comfortably in a garden you cultivated yourself.',
    reversed:
      'Working nonstop without pausing to enjoy what you have built—or tying self-worth strictly to status—robs abundance of its sweetness.',
    imagery:
      'In an ornate robe amid lush grapevines heavy with nine golden pentacles, a composed figure rests a hooded falcon effortlessly upon her gloved hand.',
    advice: 'Enjoy the fruits of your discipline with calm gratitude and quiet self-reliance.',
  },
  'pentacles-10-ten': {
    element: 'Earth',
    keywordsUp: ['Legacy', 'Lasting security', 'Family & roots', 'Generational wealth'],
    keywordsRev: ['Short-term strain', 'Family friction', 'Rethinking legacy', 'Unsettled foundations'],
    upright:
      'Enduring prosperity, shared heritage, and deeply rooted stability crown the suit of Earth. The Ten of Pentacles looks beyond quick wins toward what genuinely lasts across seasons and generations.',
    reversed:
      'Old expectations around money, home, or family traditions may need honest updating so security feels living rather than constricting.',
    imagery:
      'Beneath a stone courtyard archway, a white-haired elder rests among loyal hounds watching a family converse across ten pentacles arranged like the Tree of Life.',
    advice: 'Build for longevity and share stability generously with the people and community you love.',
  },
  'pentacles-11-page': {
    element: 'Earth',
    keywordsUp: ['Studious focus', 'Practical start', 'Opportunity', 'Grounded curiosity'],
    keywordsRev: ['Procrastination', 'Scattered study', 'Unrealized plan', 'Impatience'],
    upright:
      'Dedicated study, a promising practical offer, or careful planning sets a solid foundation. The Page of Pentacles approaches goals with sincerity, curiosity, and respect for real-world results.',
    reversed:
      'Great intentions are stalling in planning mode or losing steam on practical details. Pick one concrete skill or task and put it on the calendar.',
    imagery:
      'Standing in a blooming meadow before plowed fields and green hills, an absorbed youth lifts a golden pentacle delicately in both hands.',
    advice: 'Treat this beginning like a valued craft—learn thoroughly and take practical daily steps.',
  },
  'pentacles-12-knight': {
    element: 'Earth',
    keywordsUp: ['Reliability', 'Methodical progress', 'Persistence', 'Thoroughness'],
    keywordsRev: ['Stubborn rut', 'Stagnation', 'Boredom', 'Over-caution'],
    upright:
      'Slow, steady, and thoroughly dependable work wins the day here. Unlike the charging Knights, the Knight of Pentacles pauses atop a sturdy horse—proving that consistent follow-through outlasts flashy sprints.',
    reversed:
      'Dependability has stiffened into a tedious rut or resistance to fresh methods. Keep your reliability while welcoming one smart improvement.',
    imagery:
      'Astride a heavy black draft horse halted before freshly plowed rows of earth, a calm knight holds a golden pentacle firmly while surveying the field.',
    advice: 'Stay methodical and keep your promises; steady craftsmanship will carry you all the way.',
  },
  'pentacles-13-queen': {
    element: 'Earth',
    keywordsUp: ['Practical warmth', 'Abundance', 'Grounded care', 'Stewardship'],
    keywordsRev: ['Over-nurturing others', 'Neglected self-care', 'Work-home imbalance', 'Worry'],
    upright:
      'Warm, down-to-earth abundance and capable nurturing make everyone around you feel steadier. The Queen of Pentacles blends practical resourcefulness with genuine comfort—turning effort into sanctuary.',
    reversed:
      'Managing everyone else’s practical needs while running yourself ragged is tipping your balance. Direct your practical care back toward your own wellbeing.',
    imagery:
      'Seated on a richly carved throne beneath roses and fruit boughs, she cradles a golden pentacle gently in her lap while a small hare bounds across the meadow.',
    advice: 'Create steady comfort through simple, grounded care—for yourself as much as for others.',
  },
  'pentacles-14-king': {
    element: 'Earth',
    keywordsUp: ['Abundant mastery', 'Steadfast wealth', 'Reliable leadership', 'Realized craft'],
    keywordsRev: ['Material tunnel vision', 'Stubborn control', 'Over-cautiousness', 'Neglecting spirit'],
    upright:
      'Experienced stewardship, material security, and calm, generous mastery define this card. The King of Pentacles turns patient effort into lasting abundance—steady, practical, and deeply trustworthy.',
    reversed:
      'Fixating solely on numbers, security, or control can dull joy and flexibility. Remember that true wealth serves life, not the other way around.',
    imagery:
      'Robed in grape-embroidered velvet atop a bull-carved stone throne amid lush vines and a castle garden, the King holds scepter and golden pentacle with serene ease.',
    advice: 'Lead with calm reliability, wise stewardship, and generous real-world follow-through.',
  },
};

export const ELEMENT_DESCRIPTIONS = {
  Fire: {
    suit: 'Wands',
    domain: 'will, inspiration, courage, and creative momentum',
    short: 'Will & Creative Fire',
  },
  Water: {
    suit: 'Cups',
    domain: 'emotion, intuition, relationships, and the inner heart',
    short: 'Heart & Intuition',
  },
  Air: {
    suit: 'Swords',
    domain: 'thought, truth, communication, and decisive clarity',
    short: 'Mind & Clarity',
  },
  Earth: {
    suit: 'Pentacles',
    domain: 'craft, material stability, health, and tangible results',
    short: 'Craft & Grounding',
  },
};

/**
 * Looks up traditional Rider-Waite-Smith meanings for any card object (works seamlessly
 * with both the 1909 RWS deck and the Placeholder deck, and supports future creator decks
 * supplying inline `card.meaning` overrides).
 */
export function getCardMeaning(card) {
  if (!card) return null;
  if (card.meaning && typeof card.meaning === 'object') {
    return card.meaning;
  }
  return RWS_MEANINGS[card.id] || null;
}
