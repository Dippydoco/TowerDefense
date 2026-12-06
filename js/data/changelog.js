/* ============ changelog.js — what changed in the game, for players ============
 * Newest first. Every game change or fix gets an entry, in English, with `at` = the UTC time from
 * `date -u +%Y-%m-%dT%H:%MZ` and `v` = the new version number (raise the last number for fixes and small changes,
 * the middle one for big updates). Server, database and cost changes don't go here.
 * The newest entry's v and at are the version shown in the corner (js/main.js) and on the game hub's card.
 */
G.CHANGELOG = [
  { d: '2026-12-06', at: '2026-12-06T23:00Z', v: '0.7.0', title: 'Two new levels: Mossy Crossing and Pollen Path', new: [
    'Mossy Crossing: two trails through the old stones, one from the north and one from the south, that meet in the middle. Waves come down either trail, or both. A wild Onix lives here.',
    'Pollen Path: a long winding meadow trail with pink pollen beds that puff every few seconds, slowing any Shaded Pokémon nearby (but not flyers or Grass types). Ends with a Heracross mini-boss. Chansey can be caught here.',
    'Nine new Pokémon to face: Paras, Venonat, Venomoth, Bellsprout, Weepinbell, Ledyba, Sunkern, Pineco and Heracross.',
    'Professor Ryan introduces each new level the first time you play it, and warns you when Heracross arrives.'
  ], fix: [
    'Training Grounds: a tree no longer stands on a fence, Pokémon no longer hide behind tree trunks, and build spots no longer cut into the edge of the path.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T18:09Z', v: '0.6.3', title: 'An Ultra Ball for your first catch', new: [
    'In the Training Grounds tutorial, Professor Ryan now hands you an Ultra Ball when he teaches you to catch, and puts it straight in your hand. If you don\'t use it, you keep it.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T18:00Z', v: '0.6.2', title: 'Name box fix', fix: [
    'When Professor Ryan asked for your name, the box and the OK button ignored clicks, so the intro got stuck. You can now click the box, type your name and press OK (or Enter).'
  ] },
  { d: '2026-12-06', at: '2026-12-06T17:53Z', v: '0.6.1', title: 'Faster, more reliable loading', fix: [
    'Refreshing after an update could load a mix of old and new files and break the game. Every file now carries the version number, and the game checks for a newer version when it starts (and tells you if one arrives while you play).',
    'Sprites that failed to download (on a slow or patchy connection) stayed missing until you refreshed. They are now retried automatically.',
    'Levels now wait for every Pokémon they use, behind a short loading screen, instead of starting with grey placeholder blobs. The level preview starts loading them in the background.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T17:47Z', v: '0.6.0', title: 'Meet Professor Ryan: the tutorial', new: [
    'Professor Ryan now welcomes new players: a visual-novel style intro explains the Shade and your job, and asks your name.',
    'The Training Grounds teach the game step by step the first time: moving, building, starting waves, gold, evolving, flyers, wild Pokémon and catching, Potions, speed, hidden Diglett, Mankey and the Snorlax boss. He points at what he\'s talking about, and the level waits while he talks.',
    'He also says a few words the first time you open Towers, Research, the Shop, the Field Guide, the Trainer screen and the loadout, and sums up what to do next after the Training Grounds.',
    'Settings has a Replay tutorial button.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T17:10Z', v: '0.5.1', title: 'Waystone level markers', new: [
    'Levels on the world map are marked by waystones with a floating, spinning crystal instead of flags: blue when a level is open, grey while locked, and purple once you\'ve beaten it. Hover one to make it spin faster.',
    'The first time you see a level beaten, its crystal spins hard and turns from blue to purple with a burst of sparkles.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T17:05Z', v: '0.5.0', title: 'Cleaner menus, stat icons and range previews', new: [
    'Every stat now has an icon: damage, attacks per second, range, blast size, health, speed, Defence, Sp. Def, gold, and effects like slow, burn, stun and sleep.',
    'Range preview: while you hover a Pokémon to build, an evolution or a final branch, its range is drawn around the spot (with the current range dashed when upgrading).',
    'Towers: a compact table compares each evolution\'s stats, and the two final branches sit side by side with their stats.',
    'Research is laid out as six tracks with progress, the Field Guide as cards with each enemy\'s stats, and Settings lists the controls as keys.'
  ], fix: [
    'Menu pages no longer stretch text across the whole screen: they sit in a centred column, over the grass, with tighter spacing.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T16:54Z', v: '0.4.3', title: 'A living world map', new: [
    'The world map comes alive: trees sway in the breeze, gusts of wind sweep across with leaves and wind streaks, the level flags flap, the river sparkles as it flows, cloud shadows drift over and the Shade pulses over its grove.',
    'Wild Pokémon pass through now and then: one steps out of the house and walks the road, others wander in from the edges, and Pidgey, Butterfree or Hoppip fly over. Butterflies flutter over Pollen Path.'
  ], fix: [
    'The rock ring at Mossy Crossing no longer overlaps the road or shows a square of different grass around it.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T16:48Z', v: '0.4.2', title: 'New main menu and item icons', new: [
    'The main menu is redesigned: the world map fills the screen, with round buttons for Trainer, Towers, Research, Shop and Field Guide in the bottom-left and a big Play button in the bottom-right. Counters on each button show your level, towers caught, balls and enemies seen.',
    'Real Pokémon item icons: Poké, Great and Ultra Balls, Oran Berries for berries, and Potion, Repel, X Attack and Lure on your skill buttons in levels and in the Trainer and loadout screens.'
  ], fix: [
    'Escape (and P) pause the game again. The pause menu was being drawn behind the level, so only the backdrop changed.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T16:28Z', v: '0.4.1', title: 'New world map, full-screen levels', new: [
    'The world map is redrawn in the new art style: a sand road links the levels past the base, a rock ring, flower meadows, a bridge over the river and a fenced berry orchard, ending in the dead trees of the Shaded Grove.'
  ], fix: [
    'Levels now fill the whole window instead of leaving large black borders. Any leftover space at the sides shows grass.',
    'Flowers and bushes no longer grow on top of the path or the build spots.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T16:21Z', v: '0.4.0', title: 'Training Grounds redesigned', new: [
    'Training Grounds has a new hand-made layout: the path winds from the Shade\'s mist around a raised plateau to a red-roofed base, which enemies try to reach.',
    'The plateau is high ground, with stairs and two build spots on top (+20% range). The other build spots sit on sand clearings beside the path.',
    'New scenery: pine forests, wooden fences, flower beds and a fenced garden by the base, with wild Pokémon living around the map (Pikachu and Eevee in the garden, a sleeping Slowpoke, Butterfree, Hoppip and more). They\'re just scenery and stay out of the fight.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T16:01Z', v: '0.3.2', title: 'Sharp text', fix: [
    'Text was blurry everywhere. The game is now drawn at your screen\'s full resolution, and all text uses the sizes the pixel fonts are designed for, so it\'s sharp in levels and menus, including on screens with display scaling such as 125%.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T15:55Z', v: '0.3.1', title: 'A cleaner look for the menus', chg: [
    'New title screen on Pokémon-style grass, with the starter Pokémon.',
    'The main menu has a trainer badge with your level, your stars, Berries and balls in one bar, and a row of tiles under the map: Play (the next level), then Trainer, Towers, Research, Shop, Field Guide, Co-op and Settings, each showing something useful (towers caught, stars to spend...). Level flags are numbered.',
    'Every screen and window uses the same boxes, buttons and panels, in the style of Megamon. The buttons and ring menu in a level match too, and your name no longer hides behind the ring menu.',
    'On short screens such as phones held sideways, the menu tiles become a single row you can scroll.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T15:46Z', v: '0.3.0', title: 'New trainer and map art', new: [
    'Your trainer now uses proper Pokémon-style sprites, with walking and running animations in all four directions.',
    'Many more ways to customise your trainer: boy or girl, 4 skin tones, 8 hairstyles in up to 11 colours, 21 tops, 17 bottoms, 18 hats and 3 bags, most in several colours. Your old look was replaced with a default one, so pick a new look in the Trainer screen.',
    'The map has new Pokémon-style grass, a sand path, flowers, bushes and a fence by the base.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T15:03Z', v: '0.2.1', title: 'Version number', new: [
    'The bottom-right corner shows the game\'s version and when it was last updated.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T14:55Z', v: '0.2.0', title: 'The base game', new: [
    'A world map main menu for the first region, Verdant Woods, with one playable level (Training Grounds) and the rest marked as coming soon.',
    'You play as a trainer who runs around the map: stand on a stone spot to build a tower there, upgrade it to evolve it, and pick one of two final branches.',
    'Twelve tower Pokémon in six roles (Blocker, Splash, Single target, Special, Support, Economy). You start with six and bring five into each level.',
    'Wild Pokémon can turn up in waves: weaken them with your towers, then run over and throw a ball to add them to your collection.',
    'Enemies use Pokémon types, Defence and Sp. Def, and some fly, hide, evolve partway (Magikarp!), split apart or knock trainers down. A Snorlax guards the final wave.',
    'Three difficulties, stars, trainer levels, skills and specialties, a trainer you can customise, research with stars, a ball shop, a Field Guide, and tower levels raised with Candy.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T11:28Z', v: '0.1.0', title: 'The project begins', new: [
    'A title screen, and a button back to the game hub. You stay signed in with the same account as Megamon.'
  ] }
];
