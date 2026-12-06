/* ============ tutorial.js — everything Professor Ryan says ============
 * Rewrite freely: the game only reads the text and the few settings on each line.
 *
 * A line is either a string, or { text, pose, point, ask, shout }:
 *   text   what he says. *word* is highlighted in gold; {name} becomes the player's name.
 *   pose   'idle' (arms crossed, breathing) · 'stand' (standing tall) · 'ball' (crouched, ready to throw)
 *   point  something to point at while he says it (see js/ui/tutorial.js for the names)
 *   ask    'name': shows a box to type the player's name
 *   shout  true: the bubble shakes (for exclamations)
 * A scene step can also have gift: 'ultra' (or 'poke' / 'great'): one ball of that kind goes into the player's
 * hand when the scene ends.
 *
 * SCENES are full-screen conversations (the game pauses). HINTS are small speech bubbles at the top of the
 * screen while you play; they stay until you've done what they say.
 * The art is the Mad Professor pack by Ian Skelskey (assets/professor), used as Professor Ryan.
 */
G.TUTORIAL = {
  name: 'Prof. Ryan',

  // The very first time the game is opened, over the world map.
  intro: [
    { text: 'Ah! There you are. Welcome, welcome! Mind the cables.', pose: 'stand', shout: true },
    { text: 'I\'m *Professor Ryan*. I study the Pokémon of Verdant Woods... or I did, until *the Shade* turned up.' },
    { text: 'A purple mist, rolling in from the old grove. Any wild Pokémon it touches turns *wild-eyed and angry*.', point: 'grove' },
    { text: 'They march straight down the paths towards our homes. Not on my watch. Well... on *your* watch.' },
    { text: 'But I\'m getting ahead of myself. What should I call you?', ask: 'name' },
    { text: '{name}! A fine trainer\'s name. I can already tell you\'ll be brilliant at this.', pose: 'stand' },
    { text: 'Your Pokémon don\'t fight in battles here. They *guard the path*, each one standing on a stone spot.' },
    { text: 'And you? You\'re right there with them, running between spots to build, evolve and catch.', pose: 'ball' },
    { text: 'Let\'s start gently: the *Training Grounds*, right by my lab. Press *Play* when you\'re ready!', point: 'play' }
  ],

  // Training Grounds, the first time through. Each entry is one step; js/ui/tutorial.js decides when it starts
  // and when it's done. scene: talks with the game paused. hint: a bubble while you play.
  level: {
    welcome: { scene: [
      { text: 'Here we are! This is my lab at the end of the path. If the Shaded Pokémon reach the door...', point: 'base' },
      { text: '...you lose *lives*. Lose them all and the level is over. You\'ve got 20, so no pressure!', point: 'lives' },
      { text: 'They\'ll come out of the mist over there, and follow the path all the way round.', point: 'entrance' },
      { text: 'Stop them with *towers*: Pokémon from your team, placed on the *stone spots* along the way.', pose: 'stand' }
    ] },
    move:    { hint: 'Walk onto a *stone spot*: use *WASD* or the *arrow keys*, or just *click* the spot.', point: 'spot' },
    build:   { hint: 'This ring is your team. *Hover* a Pokémon to see how far it reaches, then *click* it to build (or press *Z X C V B*).', point: 'ring' },
    wave:    { hint: 'Lovely! Now press *Start wave* (or *N*) when you\'re ready. Build a second tower first if you like!', point: 'wave' },
    gold:    { hint: 'Each Shaded Pokémon you beat drops *gold*. Spend it on more towers between waves!', point: 'gold', time: 7 },
    upgrade: { hint: 'You can afford an upgrade! Stand on a tower and press *U* (or click it in the ring) to *evolve* it.', point: 'tower' },
    flyer:   { scene: [
      { text: 'Look up! *Zubat* - a flying Pokémon!', shout: true, point: 'flyer', pose: 'stand' },
      { text: 'Flyers ignore the ground: *Splash* towers and *Blockers* can\'t touch them.', point: 'flyer' },
      { text: 'Single target, Special and Support towers can hit them. Hover a tower in the ring to check: a *wing* means it hits flyers.' }
    ] },
    wild:    { gift: 'ultra', scene: [
      { text: 'Oh! Oh! That one\'s not Shaded. It\'s a *wild Pokémon*, just passing through!', shout: true, point: 'wild', pose: 'ball' },
      { text: 'Your towers will tire it out without hurting it. Once it\'s *weakened*, it slows right down...', point: 'wild' },
      { text: '...then run close and *throw a ball* with *Space*. Catch it and it joins your team as a new tower!', pose: 'ball' },
      { text: 'And for your very first catch, take this: an *Ultra Ball*, my best one! It\'s already in your hand.', pose: 'stand', shout: true }
    ] },
    throw:   { hint: 'It\'s weakened! Run over and press *Space* to throw your *Ultra Ball*. Quick, before it gets away!', point: 'wild' },
    potion:  { hint: 'One of your Blockers was knocked out! Stand near it and press *1* to use a *Potion*: it heals and revives them.', point: 'skill', time: 10 },
    speed:   { hint: 'Getting the hang of it! *F* doubles the speed, and calling a wave early (*N*) gives *bonus gold*.', point: 'speed', time: 9 },
    hidden:  { scene: [
      { text: '*Diglett!* Sneaky things. They tunnel along *underground*, out of sight.', shout: true, point: 'hidden' },
      { text: 'Only towers that *detect* (an *eye* in the ring, like Abra) can hit them... or *you*, if you stand close by. Your eyes spot them!' }
    ] },
    chase:   { hint: '*Mankey* will knock you flat if you stand on the path in front of it. Step aside!', point: 'chase', time: 8 },
    boss:    { scene: [
      { text: 'Is that... *Snorlax*?! The Shade has woken it up, and it is NOT happy about it.', shout: true, point: 'boss', pose: 'stand' },
      { text: 'It\'s slow, but it has a huge amount of health, and it\'ll cost you *5 lives* if it reaches the lab.' },
      { text: 'Evolve your strongest towers and keep it in range for as long as you can. You can do this, {name}!', pose: 'ball' }
    ] }
  },

  // The first time each of these levels starts (the level waits while he talks).
  levels: {
    v2: [
      { text: 'Mossy Crossing! Careful here, {name}: there are *two trails*.', pose: 'stand', shout: true },
      { text: 'Shaded Pokémon can come in from the *north*...', point: 'entrance' },
      { text: '...or from the *south*! Sometimes both at once.', point: 'entrance2' },
      { text: 'The two trails *meet in the middle* and leave together. Towers near where they join can hit both!', point: 'merge' },
      { text: 'Oh, and a wild *Onix* lives among these stones. A Blocker made of rock... I\'d love to see you catch one.', pose: 'ball' }
    ],
    v3: [
      { text: 'Achoo! Excuse me. Welcome to *Pollen Path*, the sneeziest meadow in Verdant Woods.', pose: 'stand' },
      { text: 'See those *pink flower beds*? Every few seconds they puff out a cloud of sleepy pollen.', point: 'pollen', shout: true },
      { text: 'Any Shaded Pokémon caught in it gets *drowsy* and slows right down for a moment. Free hits for your towers!', point: 'pollen' },
      { text: 'Watch the beds *glow pink* just before they puff, and build your towers close by to make the most of it.', point: 'pollen2' },
      { text: 'But careful: *Grass types* love the stuff, and *flyers* float right over it. Pollen won\'t slow them at all.' },
      { text: 'And something big has been *rustling* in the flowers at the far end. Be ready for it!', pose: 'ball' }
    ]
  },
  // Big moments in those levels (once each).
  levelEvents: {
    heracross: [
      { text: 'There it is: *Heracross*! That horn could flip a boulder.', shout: true, point: 'boss', pose: 'stand' },
      { text: 'Its armour shrugs off *physical* hits. *Special* towers like Abra and Gastly will hurt it far more!' }
    ]
  },

  // Back on the map after the Training Grounds.
  after: [
    { text: 'What a show, {name}! The Training Grounds are safe, thanks to you.', pose: 'stand', shout: true },
    { text: 'Every level gives *Berries* and *XP*, and *stars* if you win: up to 3, for how many lives you keep.' },
    { text: 'Spend stars on permanent upgrades in *Research*.', point: 'research' },
    { text: 'Berries buy *balls* in the *Shop*. You\'ll want plenty: every wild Pokémon is a new tower.', point: 'shop' },
    { text: 'And your Pokémon live in *Towers*, where you can level them up and plan their final evolutions.', point: 'towers' },
    { text: 'The Shade is still spreading through Verdant Woods. When you\'re ready, follow the road. I\'ll be here if you need me!', pose: 'idle' }
  ],

  // The first time each menu is opened.
  menus: {
    towers: [{ text: 'Your *Towers*! Every Pokémon you own, with its stats at each evolution, and the two final forms to pick from in a level.' },
             { text: 'Catch the same Pokémon again for *Candy*, and use Candy and Berries to *level it up* for good.' }],
    research: [{ text: '*Research*: spend the stars you win on permanent upgrades. Go down a track in order.' },
               { text: 'Refunds are free, so try things out!', pose: 'stand' }],
    shop: [{ text: 'Balls! Great Balls and Ultra Balls catch more easily. You take up to *5* into each level.', pose: 'ball' }],
    guide: [{ text: 'My *Field Guide*: every Shaded Pokémon you\'ve met, with its health, speed and tricks.' }],
    trainer: [{ text: 'Looking sharp! Change your look here, and check which *skills* unlock as you level up.', pose: 'stand' }],
    loadout: [{ text: 'Pick *5 towers* to take in. Try to bring different *roles*: you get a damage bonus for 4 or more!' },
              { text: 'I\'ll warn you below if the level has something your team can\'t handle, like flyers.' }]
  }
};
